import { useSyncExternalStore } from 'react';
import { alsDatei, ausDatei, charakterZusammenfuehren, fernUebernehmen, gleich } from '../lib/charaktere';
import type { Charakter } from '../lib/typen';
import { commitNachricht, erstelleClient, PFADE, REPO, SyncFehler, verbindungEintragen, type Limit, type VerbindungsDatei } from '../lib/githubSync';
import { geaenderteEintraege, naechsteAbfrage } from '../lib/takt';
import { istTisch, lanSetzen, missionSetzen, spielleitungEintragen, spielleitungFreigeben, type Tisch } from '../lib/tisch';
import { lanEinrichten, lanHostMitVerbindungen, lanSchritt, lanSpielerVerbunden } from './lan';
import { HOST_UPLOAD_MS } from '../lib/lan';
import { beiKampfAenderung, kampfAbfragen, kampfEtagVergessen, kampfHochladen, missionFuerKampf, offeneKampfEreignisse } from './kampf';
import { beiSpielAenderung, hatOffenes, missionFuerSpiel, spielAbfragen, spielEtagsVergessen, spielHochladen } from './spiel';
import { missionFuerWuerfe, offeneWuerfe, wuerfeAbfragen, wuerfeHochladen } from './wuerfe';
import { beiLokalerAenderung, holeCharakter, holeStand, offeneUploads, setzeDaten, setzeSyncInfo, uploadErledigt } from './store';

// Abgleich mit dem privaten Repo: liest regelmäßig dnd/tisch.json (bedingt mit ETag, kostet dann kein Kontingent),
// schneller während einer Mission, pausiert im Hintergrund. Schreiben nur auf Aktion (Spielleitung, Sync-Test).

export type SyncStatus = 'aus' | 'laeuft' | 'ok' | 'fehler';

export interface SyncZustand {
  status: SyncStatus;
  meldung?: string;
  limit?: Limit;
  gesperrtBis?: number;
  tisch: Tisch | null;
  /** wurde der Tisch schon einmal vom Repo gelesen? */
  geladen: boolean;
}

const gespeichert = holeStand().syncInfo.tisch;
let zustand: SyncZustand = {
  status: holeStand().token ? 'ok' : 'aus',
  tisch: istTisch(gespeichert) ? gespeichert : null,
  geladen: false,
};
let etag: string | undefined;
const hoerer = new Set<() => void>();

function setze(teil: Partial<SyncZustand>) {
  zustand = { ...zustand, ...teil };
  for (const h of hoerer) h();
}

export function useSync(): SyncZustand {
  return useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => hoerer.delete(h);
    },
    () => zustand,
  );
}

function client() {
  const { token } = holeStand();
  return erstelleClient({ token, beiLimit: (limit) => setze({ limit }) });
}

function fehler(err: unknown) {
  if (err instanceof SyncFehler) {
    setze({ status: 'fehler', meldung: err.message, gesperrtBis: err.art === 'limit' ? err.wiederAb : zustand.gesperrtBis });
  } else {
    console.error(err);
    setze({ status: 'fehler', meldung: 'Abgleich fehlgeschlagen.' });
  }
}

function tischUebernehmen(t: Tisch | null) {
  setze({ tisch: t, geladen: true });
  setzeSyncInfo({ tisch: t ?? undefined, letzterAbgleich: new Date().toISOString() });
}

/** Tisch vom Host (WLAN-Modus). */
export function tischVomHost(t: Tisch | null) {
  if (JSON.stringify(t) === JSON.stringify(zustand.tisch)) return;
  tischUebernehmen(t);
  const missionId = t?.missionId ?? holeStand().geraet.missionId;
  missionFuerWuerfe(missionId);
  missionFuerSpiel(missionId);
  missionFuerKampf(missionId);
}

export function abonniereSync(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

// ---------- Charaktere ----------

let ordnerEtag: string | undefined;
/** zuletzt gesehene sha je Charakter-Datei */
const shaBekannt = new Map<string, string>();

/** Liest geänderte Charakter-Dateien und führt sie in die lokale Liste zusammen. */
async function charaktereAbfragen() {
  const c = client();
  const r = await c.auflistenBedingt(PFADE.charaktere, ordnerEtag);
  if (r.status === 'unveraendert') return;
  ordnerEtag = r.etag;
  const fern: Charakter[] = [];
  for (const e of r.eintraege) {
    if (!e.name.endsWith('.json')) continue;
    const id = e.name.slice(0, -5);
    if (shaBekannt.get(id) === e.sha) continue;
    const d = await c.lesen(e.pfad);
    if (d.status !== 'ok') continue;
    const ch = ausDatei(d.inhalt);
    shaBekannt.set(id, e.sha);
    if (ch) fern.push(ch);
  }
  if (!fern.length) return;
  const e = fernUebernehmen(holeStand().daten.charaktere, fern);
  if (e.geaendert.length) setzeDaten((d) => ({ ...d, charaktere: e.liste }));
}

/** Lädt alle offenen eigenen Charaktere hoch (lesen → zusammenführen → schreiben mit sha). */
async function hochladen() {
  const { geraet } = holeStand();
  for (const id of offeneUploads()) {
    const lokal = holeCharakter(id);
    if (!lokal) {
      uploadErledigt(id);
      continue;
    }
    let ergebnis: Charakter | null = null;
    await client().aktualisieren(
      PFADE.charakter(id),
      (alt) => {
        const altC = ausDatei(alt);
        ergebnis = charakterZusammenfuehren(altC, lokal);
        return gleich(altC, ergebnis) ? null : alsDatei(ergebnis!);
      },
      commitNachricht(geraet.name, `Charakter ${lokal.name}`),
    );
    uploadErledigt(id);
    ordnerEtag = undefined;
    const fertig = ergebnis as Charakter | null;
    if (fertig && !gleich(fertig, holeCharakter(id) ?? null)) {
      setzeDaten((d) => ({ ...d, charaktere: d.charaktere.map((x) => (x.id === id ? charakterZusammenfuehren(x, fertig)! : x)) }));
    }
  }
}

let laeuft = false;
let letzterHostUpload = 0;
/** ETag und Einträge des Ordners dnd/ beim letzten erfolgreichen Abgleich */
let wurzelEtag: string | undefined;
let wurzelStand: ReadonlyMap<string, string> = new Map();
let letzteMission: string | undefined | null = null;

/** Liest den Tisch einmal (bedingt). */
export async function abfragen(): Promise<void> {
  const { token } = holeStand();
  if (!token) {
    setze({ status: 'aus', meldung: undefined });
    return;
  }
  if (laeuft) return;
  if (zustand.gesperrtBis && zustand.gesperrtBis > Date.now()) return;
  // WLAN-Modus: Spieler mit Host-Verbindung fragen GitHub gar nicht ab
  if (lanSpielerVerbunden()) {
    if (zustand.status !== 'ok') setze({ status: 'ok', meldung: undefined });
    return;
  }
  laeuft = true;
  if (zustand.status !== 'ok') setze({ status: 'laeuft' });
  try {
    // Ein Abruf pro Takt: Der Ordner dnd/ (bedingt mit ETag). Nur was sich darin geändert hat, wird gelesen.
    const w = await client().auflistenBedingt(REPO.ordner, wurzelEtag, true);
    const erstes = !zustand.geladen || !wurzelEtag;
    const neu = w.status === 'ok' ? geaenderteEintraege(wurzelStand, w.eintraege) : null;
    const hat = (name: string) => erstes || !!neu?.geaendert.has(name);

    if (hat('tisch.json')) {
      const r = await client().lesen<Tisch>(PFADE.tisch, etag);
      if (r.status === 'ok') {
        etag = r.etag;
        tischUebernehmen(istTisch(r.inhalt) ? r.inhalt : null);
      } else if (r.status === 'fehlt') {
        etag = undefined;
        tischUebernehmen(null);
      }
    }
    setzeSyncInfo({ letzterAbgleich: new Date().toISOString() });
    if (!zustand.geladen) setze({ geladen: true });
    try {
      await lanSchritt(client(), zustand.tisch, hat('lan'));
    } catch (err) {
      console.warn('WLAN-Verbindungsaufbau', err);
    }

    const missionId = zustand.tisch?.missionId ?? holeStand().geraet.missionId;
    const missionNeu = missionId !== letzteMission;
    missionFuerWuerfe(missionId);
    missionFuerSpiel(missionId);
    missionFuerKampf(missionId);
    // Host im WLAN-Modus sammelt und schreibt höchstens jede Minute
    const hochladenJetzt = !lanHostMitVerbindungen() || Date.now() - letzterHostUpload >= HOST_UPLOAD_MS;
    if (hochladenJetzt) {
      if (lanHostMitVerbindungen()) letzterHostUpload = Date.now();
      if (offeneWuerfe()) await wuerfeHochladen(client(), holeStand().geraet.name);
      if (hatOffenes()) await spielHochladen(client(), holeStand().geraet.name);
      if (offeneKampfEreignisse()) await kampfHochladen(client(), holeStand().geraet.name);
      if (offeneUploads().length) await hochladen();
    }
    if (missionNeu || hat('missionen')) {
      await wuerfeAbfragen(client(), holeStand().geraet.id);
      await spielAbfragen(client());
      await kampfAbfragen(client());
    }
    if (hat('charaktere')) await charaktereAbfragen();
    // erst nach Erfolg merken, sonst beim nächsten Takt erneut versuchen
    letzteMission = missionId;
    if (w.status === 'ok' && neu) {
      wurzelEtag = w.etag;
      wurzelStand = neu.stand;
    }
    setze({ status: 'ok', meldung: undefined, gesperrtBis: undefined });
  } catch (err) {
    fehler(err);
  } finally {
    laeuft = false;
  }
}

/** Eigenen Wurf sofort hochladen (ohne auf den Takt zu warten). */
export async function wurfSenden(): Promise<void> {
  if (!holeStand().token || lanSpielerVerbunden() || lanHostMitVerbindungen()) return;
  try {
    await wuerfeHochladen(client(), holeStand().geraet.name);
  } catch (err) {
    fehler(err);
  }
}

/** Ändert den Tisch (nur Spielleitung). Liefert den neuen Tisch oder wirft. */
async function tischAendern(aendern: (alt: Tisch | null) => Tisch | null, was: string): Promise<Tisch | null> {
  const { geraet } = holeStand();
  const e = await client().aktualisieren<Tisch>(PFADE.tisch, (alt) => aendern(istTisch(alt) ? alt : null), commitNachricht(geraet.name, was));
  etag = undefined;
  tischUebernehmen(e.inhalt);
  setze({ status: 'ok', meldung: undefined });
  return e.inhalt;
}

export async function spielleitungAnmelden(): Promise<void> {
  const { geraet, token } = holeStand();
  if (!token) return;
  try {
    await tischAendern((alt) => spielleitungEintragen(alt, geraet), 'übernimmt die Spielleitung');
  } catch (err) {
    fehler(err);
  }
}

export async function spielleitungAbmelden(): Promise<void> {
  const { geraet, token } = holeStand();
  if (!token) return;
  try {
    await tischAendern((alt) => spielleitungFreigeben(alt, geraet.id), 'gibt die Spielleitung ab');
  } catch (err) {
    fehler(err);
  }
}

/** Mission für alle wählen. Gibt false zurück, wenn ein anderes Gerät Spielleitung ist. */
export async function missionFuerAlle(missionId: string | undefined): Promise<boolean> {
  const { geraet, token } = holeStand();
  if (!token) return true;
  try {
    const t = await tischAendern((alt) => missionSetzen(alt, geraet, missionId), missionId ? `wählt Mission ${missionId}` : 'hebt die Missionswahl auf');
    return !t?.spielleitung || t.spielleitung.geraetId === geraet.id;
  } catch (err) {
    fehler(err);
    throw err;
  }
}

/** WLAN-Modus an/aus (nur Spielleitung): trägt dieses Gerät als Host im Tisch ein. */
export async function wlanModus(an: boolean): Promise<void> {
  const { geraet, token } = holeStand();
  if (!token) return;
  try {
    await tischAendern((alt) => lanSetzen(alt, geraet.id, an), an ? 'startet den WLAN-Modus' : 'beendet den WLAN-Modus');
    void abfragen();
  } catch (err) {
    fehler(err);
  }
}

/** Schreibt dnd/_verbindung.json und liefert die eingetragenen Geräte. */
export async function syncTesten(): Promise<VerbindungsDatei> {
  const { geraet } = holeStand();
  const e = await client().aktualisieren<VerbindungsDatei>(
    PFADE.verbindung,
    (alt) => verbindungEintragen(alt, { id: geraet.id, name: geraet.name, rolle: geraet.rolle }),
    commitNachricht(geraet.name, 'Sync-Test'),
  );
  setze({ status: 'ok', meldung: undefined });
  return e.inhalt!;
}

export function tokenGeaendert() {
  etag = undefined;
  ordnerEtag = undefined;
  shaBekannt.clear();
  spielEtagsVergessen();
  wurzelEtag = undefined;
  wurzelStand = new Map();
  letzteMission = null;
  kampfEtagVergessen();
  setze({ status: holeStand().token ? 'laeuft' : 'aus', meldung: undefined, gesperrtBis: undefined, geladen: false });
  void abfragen();
}

let gestartet = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function planen() {
  clearTimeout(timer);
  const ms = naechsteAbfrage({
    imSpiel: !!zustand.tisch?.missionId,
    sichtbar: document.visibilityState === 'visible',
    limit: zustand.limit,
    gesperrtBis: zustand.gesperrtBis,
    jetzt: Date.now(),
  });
  if (ms === null) return; // im Hintergrund: pausiert bis visibilitychange
  timer = setTimeout(async () => {
    await abfragen();
    planen();
  }, ms);
}

/** Einmal beim App-Start aufrufen. */
export function starteAbfrage() {
  if (gestartet || typeof window === 'undefined') return;
  gestartet = true;
  lanEinrichten({ tisch: () => zustand.tisch, tischVomHost, abonniere: abonniereSync });
  void abfragen().then(planen);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void abfragen().then(planen);
    else clearTimeout(timer);
  });
  window.addEventListener('online', () => void abfragen().then(planen));
  // eigene Änderungen kurz danach hochladen
  let upload: ReturnType<typeof setTimeout> | undefined;
  const bald = (ms: number) => {
    clearTimeout(upload);
    upload = setTimeout(() => void abfragen(), ms);
  };
  beiLokalerAenderung(() => bald(2000));
  beiSpielAenderung(() => bald(300));
  beiKampfAenderung(() => bald(200));
}

/** Tage bis zum Ablauf des Tokens (negativ = abgelaufen), sonst undefined. */
export function tageBisAblauf(ablauf?: string, jetzt = new Date()): number | undefined {
  if (!ablauf) return undefined;
  return Math.floor((new Date(ablauf + 'T23:59:59').getTime() - jetzt.getTime()) / 86400000);
}
