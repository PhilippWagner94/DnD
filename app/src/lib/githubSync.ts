// Abgleich über das private Repo Apps_privat, Ordner dnd/ (Muster aus Weltreise, siehe docs/KONZEPT.md Abschnitt 21).
// Viele kleine Dateien statt einer großen, weil 4–6 Handys gleichzeitig schreiben.
// Ablauf beim Schreiben: lesen (mit sha) → ändern → schreiben mit altem sha; bei 409/422 neu beginnen.

/** Repo und Pfade an einer Stelle. */
export const REPO = {
  owner: 'PhilippWagner94',
  name: 'Apps_privat',
  ordner: 'dnd',
};

export const PFADE = {
  /** Testdatei für „Sync prüfen“: jedes Gerät trägt sich mit Zeitstempel ein */
  verbindung: `${REPO.ordner}/_verbindung.json`,
  /** Wer ist Spielleitung, welche Mission läuft (schreibt nur die Spielleitung) */
  tisch: `${REPO.ordner}/tisch.json`,
  charaktere: `${REPO.ordner}/charaktere`,
  charakter: (id: string) => `${REPO.ordner}/charaktere/${id}.json`,
  spiel: (missionId: string) => `${REPO.ordner}/missionen/${missionId}/spiel.json`,
  wuerfe: (missionId: string) => `${REPO.ordner}/missionen/${missionId}/wuerfe.json`,
  wuensche: (missionId: string) => `${REPO.ordner}/missionen/${missionId}/wuensche.json`,
  kampf: (missionId: string) => `${REPO.ordner}/missionen/${missionId}/kampf.json`,
  /** Verbindungsaufbau im WLAN-Modus */
  lanOrdner: `${REPO.ordner}/lan`,
  lan: (geraetId: string) => `${REPO.ordner}/lan/${geraetId}.json`,
  npcs: `${REPO.ordner}/npc`,
  npc: (id: string) => `${REPO.ordner}/npc/${id}.json`,
};

const API = 'https://api.github.com';

export type FehlerArt = 'token' | 'rechte' | 'repo' | 'netz' | 'konflikt' | 'datei' | 'limit' | 'sonst';

export class SyncFehler extends Error {
  constructor(
    message: string,
    public art: FehlerArt = 'sonst',
    /** bei 'limit': ab wann wieder abgefragt werden darf (ms seit 1970) */
    public wiederAb?: number,
  ) {
    super(message);
  }
}

export interface Limit {
  /** verbleibende Anfragen in dieser Stunde */
  rest: number;
  /** Zeitpunkt, an dem das Kontingent zurückgesetzt wird (ms seit 1970) */
  reset: number;
}

type Fetch = typeof fetch;

// UTF-8-sicheres Base64 (Umlaute, Emojis)
export function zuBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function ausBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Liest Rate-Limit-Angaben aus den Antwort-Headern. */
export function limitAus(r: Response): Limit | undefined {
  const rest = r.headers.get('x-ratelimit-remaining');
  const reset = r.headers.get('x-ratelimit-reset');
  if (rest === null || reset === null) return undefined;
  return { rest: Number(rest), reset: Number(reset) * 1000 };
}

/** Ist die Antwort ein Rate-Limit-Fehler? (403 mit Rest 0, 429 oder Retry-After) */
export function istLimitFehler(r: Response): boolean {
  if (r.status === 429) return true;
  if (r.status !== 403) return false;
  return r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after') !== null;
}

function fehlerAus(r: Response, wo: string, jetzt: number): SyncFehler {
  if (istLimitFehler(r)) {
    const retry = r.headers.get('retry-after');
    const reset = limitAus(r)?.reset;
    const wiederAb = retry ? jetzt + Number(retry) * 1000 : reset ?? jetzt + 60_000;
    const uhr = new Date(wiederAb).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    return new SyncFehler(`GitHub-Abfragelimit erreicht. Der Abgleich pausiert bis ca. ${uhr} Uhr.`, 'limit', wiederAb);
  }
  if (r.status === 401) return new SyncFehler('Der Token ist ungültig oder abgelaufen.', 'token');
  if (r.status === 403) return new SyncFehler('Der Token darf das nicht. Rechte prüfen: Contents „Read and write“.', 'rechte');
  if (r.status === 404) return new SyncFehler(`Repo ${REPO.name} nicht gefunden. Ist der Token für dieses Repo freigegeben?`, 'repo');
  if (r.status === 409 || r.status === 422) return new SyncFehler('Gleichzeitige Änderung.', 'konflikt');
  return new SyncFehler(`GitHub-Fehler ${r.status} beim ${wo}.`);
}

export type LeseErgebnis<T> =
  | { status: 'fehlt' }
  | { status: 'unveraendert' }
  | { status: 'ok'; inhalt: T; sha: string; etag?: string };

export interface DateiEintrag {
  name: string;
  pfad: string;
  sha: string;
  /** Unterordner (nur bei `auflistenBedingt(…, …, true)`); sein sha ändert sich, sobald sich darin etwas ändert */
  ordner?: true;
}

export interface Verbindung {
  ok: true;
  /** Ablaufdatum des Tokens, wenn GitHub es mitteilt (ISO-Datum) */
  ablauf?: string;
}

export interface ClientOptionen {
  token: string;
  fetch?: Fetch;
  /** wird nach jeder Antwort mit den Limit-Angaben aufgerufen */
  beiLimit?: (l: Limit) => void;
  jetzt?: () => number;
}

export type GitHubClient = ReturnType<typeof erstelleClient>;

/** Kleiner Client für die Contents-API. Alle Funktionen sind ohne Netz testbar (fetch übergeben). */
export function erstelleClient(opt: ClientOptionen) {
  const f: Fetch = opt.fetch ?? ((...a) => fetch(...a));
  const jetzt = opt.jetzt ?? Date.now;
  const basis = `${API}/repos/${REPO.owner}/${REPO.name}`;

  function kopf(extra: Record<string, string> = {}): HeadersInit {
    return {
      Authorization: `Bearer ${opt.token.trim()}`,
      // bewusst wenige Header: GitHub erlaubt sie bei Anfragen aus dem Browser (CORS)
      Accept: 'application/vnd.github+json',
      ...extra,
    };
  }

  async function anfrage(url: string, init: RequestInit = {}): Promise<Response> {
    let r: Response;
    try {
      r = await f(url, { ...init, cache: 'no-store' });
    } catch {
      throw new SyncFehler('Keine Verbindung zu GitHub. Später erneut versuchen.', 'netz');
    }
    const l = limitAus(r);
    if (l) opt.beiLimit?.(l);
    return r;
  }

  /**
   * Liest eine JSON-Datei. Mit `etag` wird bedingt gefragt: Eine unveränderte Datei kostet dann
   * kein Abfragekontingent (GitHub zählt 304-Antworten nicht).
   */
  async function lesen<T = unknown>(pfad: string, etag?: string): Promise<LeseErgebnis<T>> {
    const r = await anfrage(`${basis}/contents/${pfad}`, { headers: kopf(etag ? { 'If-None-Match': etag } : {}) });
    if (r.status === 304) return { status: 'unveraendert' };
    if (r.status === 404) return { status: 'fehlt' };
    if (!r.ok) throw fehlerAus(r, 'Lesen', jetzt());
    const j = (await r.json()) as { sha: string; content?: string; encoding?: string };
    let text: string;
    if (j.content && j.encoding === 'base64') {
      text = ausBase64(j.content);
    } else {
      // Dateien über 1 MB liefert die Contents-API ohne Inhalt → über die Blob-API holen
      const b = await anfrage(`${basis}/git/blobs/${j.sha}`, { headers: kopf() });
      if (!b.ok) throw fehlerAus(b, 'Lesen', jetzt());
      text = ausBase64(((await b.json()) as { content: string }).content);
    }
    let inhalt: T;
    try {
      inhalt = JSON.parse(text) as T;
    } catch {
      throw new SyncFehler(`${pfad} im privaten Repo ist kein gültiges JSON.`, 'datei');
    }
    return { status: 'ok', inhalt, sha: j.sha, etag: r.headers.get('etag') ?? undefined };
  }

  /** Schreibt eine Datei. Ohne `sha` wird sie neu angelegt. Wirft SyncFehler('konflikt'), wenn jemand schneller war. */
  async function schreiben(pfad: string, inhalt: unknown, sha: string | undefined, nachricht: string): Promise<string> {
    const r = await anfrage(`${basis}/contents/${pfad}`, {
      method: 'PUT',
      headers: kopf({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ message: nachricht, content: zuBase64(JSON.stringify(inhalt, null, 1)), ...(sha ? { sha } : {}) }),
    });
    if (!r.ok) throw fehlerAus(r, 'Schreiben', jetzt());
    const j = (await r.json().catch(() => ({}))) as { content?: { sha?: string } };
    return j.content?.sha ?? '';
  }

  /** Listet die Dateien eines Ordners. Fehlt der Ordner, ist die Liste leer. */
  async function auflisten(ordner: string): Promise<DateiEintrag[]> {
    const r = await anfrage(`${basis}/contents/${ordner}`, { headers: kopf() });
    if (r.status === 404) return [];
    if (!r.ok) throw fehlerAus(r, 'Auflisten', jetzt());
    const j = (await r.json()) as { type: string; name: string; path: string; sha: string }[];
    if (!Array.isArray(j)) return [];
    return j.filter((e) => e.type === 'file').map((e) => ({ name: e.name, pfad: e.path, sha: e.sha }));
  }

  /** Wie auflisten, aber bedingt mit ETag: ein unveränderter Ordner kostet kein Abfragekontingent. `mitOrdnern` liefert auch Unterordner. */
  async function auflistenBedingt(
    ordner: string,
    etag?: string,
    mitOrdnern = false,
  ): Promise<{ status: 'unveraendert' } | { status: 'ok'; eintraege: DateiEintrag[]; etag?: string }> {
    const r = await anfrage(`${basis}/contents/${ordner}`, { headers: kopf(etag ? { 'If-None-Match': etag } : {}) });
    if (r.status === 304) return { status: 'unveraendert' };
    if (r.status === 404) return { status: 'ok', eintraege: [] };
    if (!r.ok) throw fehlerAus(r, 'Auflisten', jetzt());
    const j = (await r.json()) as { type: string; name: string; path: string; sha: string }[];
    const eintraege: DateiEintrag[] = Array.isArray(j)
      ? j
          .filter((e) => e.type === 'file' || (mitOrdnern && e.type === 'dir'))
          .map((e) => (e.type === 'dir' ? { name: e.name, pfad: e.path, sha: e.sha, ordner: true as const } : { name: e.name, pfad: e.path, sha: e.sha }))
      : [];
    return { status: 'ok', eintraege, etag: r.headers.get('etag') ?? undefined };
  }

  /**
   * Liest, ändert und schreibt eine Datei. `aendern` bekommt den aktuellen Inhalt (oder null) und liefert den neuen;
   * gibt sie null zurück, wird nichts geschrieben. Bei einem Konflikt wird bis zu `versuche`-mal neu gelesen.
   */
  async function aktualisieren<T>(
    pfad: string,
    aendern: (alt: T | null) => T | null,
    nachricht: string,
    versuche = 3,
  ): Promise<{ inhalt: T | null; geschrieben: boolean; versuche: number }> {
    for (let versuch = 1; ; versuch++) {
      const alt = await lesen<T>(pfad);
      const altInhalt = alt.status === 'ok' ? alt.inhalt : null;
      const neu = aendern(altInhalt);
      if (neu === null) return { inhalt: altInhalt, geschrieben: false, versuche: versuch };
      try {
        await schreiben(pfad, neu, alt.status === 'ok' ? alt.sha : undefined, nachricht);
        return { inhalt: neu, geschrieben: true, versuche: versuch };
      } catch (e) {
        if (e instanceof SyncFehler && e.art === 'konflikt' && versuch < versuche) continue;
        throw e;
      }
    }
  }

  /** Prüft Token und Rechte auf das private Repo. */
  async function testeVerbindung(): Promise<Verbindung> {
    if (!opt.token.trim()) throw new SyncFehler('Bitte den Token einfügen.', 'token');
    const r = await anfrage(basis, { headers: kopf() });
    if (!r.ok) throw fehlerAus(r, 'Verbindungstest', jetzt());
    const j = (await r.json()) as { private?: boolean; permissions?: { push?: boolean } };
    if (j.permissions && !j.permissions.push) {
      throw new SyncFehler('Der Token darf nur lesen. Bitte Contents auf „Read and write“ stellen.', 'rechte');
    }
    if (j.private === false) {
      throw new SyncFehler(`Achtung: ${REPO.name} ist öffentlich! Bitte in GitHub auf „Private“ stellen.`, 'repo');
    }
    // z. B. „2027-12-01 00:00:00 UTC“ (nur lesbar, wenn GitHub den Header freigibt)
    const kopfAblauf = r.headers.get('github-authentication-token-expiration');
    return { ok: true, ablauf: kopfAblauf ? kopfAblauf.slice(0, 10) : undefined };
  }

  return { lesen, schreiben, auflisten, auflistenBedingt, aktualisieren, testeVerbindung };
}

// ---------- Testdatei dnd/_verbindung.json ----------

export interface VerbindungsDatei {
  format: 'dnd-verbindung';
  version: 1;
  geraete: Record<string, { name: string; rolle?: string; zeit: string }>;
}

/** Trägt dieses Gerät in die Testdatei ein (andere Einträge bleiben erhalten). */
export function verbindungEintragen(
  alt: VerbindungsDatei | null,
  geraet: { id: string; name: string; rolle?: string },
  jetzt = new Date(),
): VerbindungsDatei {
  const geraete = alt?.format === 'dnd-verbindung' ? { ...alt.geraete } : {};
  geraete[geraet.id] = { name: geraet.name || 'Ohne Name', rolle: geraet.rolle, zeit: jetzt.toISOString() };
  return { format: 'dnd-verbindung', version: 1, geraete };
}

/** Commit-Nachricht mit Gerätenamen. */
export function commitNachricht(name: string, was: string): string {
  return `DnD: ${name || 'Gerät'} – ${was}`;
}
