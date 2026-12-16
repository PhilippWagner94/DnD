import { useSyncExternalStore } from 'react';
import { belohnungAnwenden } from '../lib/belohnung';
import { alsDatei, ausDatei } from '../lib/charaktere';
import { commitNachricht, PFADE, type GitHubClient } from '../lib/githubSync';
import { istSpielstand, spielstandZusammenfuehren, wuenscheZusammenfuehren } from '../lib/spielstand';
import type { Aktionswunsch, Belohnung, Charakter, Spielstand, WunschLog } from '../lib/typen';
import { holeStand, setzeDaten } from './store';

// Erkundung: Spielstand (dnd/missionen/<id>/spiel.json, schreibt nur die Spielleitung) und
// Aktionswünsche (dnd/missionen/<id>/wuensche.json, alle hängen nur an).
// Alles wirkt sofort lokal; offene Änderungen werden beim nächsten Abgleich hochgeladen.
// Ohne Token läuft alles nur auf diesem Gerät (z. B. Testmodus allein).

const KEY = 'dnd:spiel:v1';
const KEY_OFFEN = 'dnd:spiel-offen:v1';

interface Offen {
  /** Spielstand der Spielleitung muss hochgeladen werden */
  spiel?: boolean;
  wuensche: Aktionswunsch[];
  /** Belohnungen für Charaktere anderer Geräte */
  belohnungen: { charakterId: string; belohnung: Belohnung }[];
}

export interface SpielZustand {
  missionId?: string;
  spielstand: Spielstand | null;
  wuensche: Aktionswunsch[];
}

function lies<T>(key: string, fallback: T): T {
  try {
    const t = localStorage.getItem(key);
    return t ? (JSON.parse(t) as T) : fallback;
  } catch {
    return fallback;
  }
}
function schreib(key: string, wert: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(wert));
  } catch {
    /* voll */
  }
}

let zustand: SpielZustand = lies<SpielZustand>(KEY, { spielstand: null, wuensche: [] });
let offen: Offen = { wuensche: [], belohnungen: [], ...lies<Partial<Offen>>(KEY_OFFEN, {}) };
let etagSpiel: string | undefined;
let etagWuensche: string | undefined;
const hoerer = new Set<() => void>();
const aenderungsHoerer = new Set<() => void>();

function setze(teil: Partial<SpielZustand>) {
  zustand = { ...zustand, ...teil };
  schreib(KEY, zustand);
  for (const h of hoerer) h();
}
function offenSetzen(teil: Partial<Offen>) {
  offen = { ...offen, ...teil };
  schreib(KEY_OFFEN, offen);
}
function geaendert() {
  for (const h of aenderungsHoerer) h();
}

export function useSpiel(): SpielZustand {
  return useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => hoerer.delete(h);
    },
    () => zustand,
  );
}
export function holeSpiel(): SpielZustand {
  return zustand;
}

/** Wird aufgerufen, wenn etwas hochzuladen ist (sync.ts stößt dann einen Abgleich an). */
export function beiSpielAenderung(h: () => void) {
  aenderungsHoerer.add(h);
  return () => aenderungsHoerer.delete(h);
}

/** Wechsel der Mission: anderer Spielstand. */
export function missionFuerSpiel(missionId: string | undefined) {
  if (missionId === zustand.missionId) return;
  etagSpiel = undefined;
  etagWuensche = undefined;
  setze({
    missionId,
    spielstand: null,
    wuensche: offen.wuensche.filter((w) => w.missionId === missionId),
  });
}

/** Spielleitung: Spielstand ändern (wirkt sofort, Upload folgt). */
export function spielAendern(f: (s: Spielstand | null) => Spielstand | null) {
  const neu = f(zustand.spielstand);
  if (neu === zustand.spielstand) return;
  setze({ spielstand: neu, missionId: neu?.missionId ?? zustand.missionId });
  offenSetzen({ spiel: true });
  geaendert();
}

/** Spieler: Aktionswunsch senden. */
export function wunschSenden(w: Aktionswunsch) {
  offenSetzen({ wuensche: [...offen.wuensche, w] });
  setze({ wuensche: wuenscheZusammenfuehren(zustand.wuensche, [w]) });
  geaendert();
}

/**
 * Spielleitung: Belohnung vergeben. Testcharaktere und eigene Charaktere werden nur lokal geändert
 * (eigene lädt der normale Charakter-Upload hoch), fremde Charaktere über eine Warteschlange direkt in ihrer Datei.
 */
export function belohnungVergeben(charakterId: string, b: Belohnung, eigenerUpload: (c: Charakter) => void) {
  const { daten, geraet } = holeStand();
  const c = daten.charaktere.find((x) => x.id === charakterId);
  if (!c) return;
  const neu = belohnungAnwenden(c, b);
  if (c.istTest) {
    setzeDaten((d) => ({ ...d, charaktere: d.charaktere.map((x) => (x.id === c.id ? neu : x)) }));
    return;
  }
  if (c.besitzer === geraet.id) {
    eigenerUpload(neu);
    return;
  }
  setzeDaten((d) => ({ ...d, charaktere: d.charaktere.map((x) => (x.id === c.id ? neu : x)) }));
  offenSetzen({ belohnungen: [...offen.belohnungen, { charakterId, belohnung: b }] });
  geaendert();
}

export function hatOffenes(): boolean {
  return !!offen.spiel || offen.wuensche.length > 0 || offen.belohnungen.length > 0;
}

/** Lädt offene Änderungen hoch. */
export async function spielHochladen(c: GitHubClient, name: string): Promise<void> {
  // Belohnungen in die Charakter-Dateien anderer Geräte
  for (const { charakterId, belohnung } of [...offen.belohnungen]) {
    const lokal = holeStand().daten.charaktere.find((x) => x.id === charakterId) ?? null;
    await c.aktualisieren<unknown>(
      PFADE.charakter(charakterId),
      (alt) => {
        const altC = ausDatei(alt);
        const basis = altC ?? lokal;
        if (!basis) return null;
        if (basis.belohnungen?.some((x) => x.id === belohnung.id)) return null;
        return alsDatei(belohnungAnwenden(basis, belohnung));
      },
      commitNachricht(name, `belohnt ${lokal?.name ?? 'Charakter'}`),
    );
    offenSetzen({ belohnungen: offen.belohnungen.filter((x) => x.belohnung.id !== belohnung.id || x.charakterId !== charakterId) });
  }

  // Aktionswünsche anhängen
  const nachMission = new Map<string, Aktionswunsch[]>();
  for (const w of offen.wuensche) nachMission.set(w.missionId, [...(nachMission.get(w.missionId) ?? []), w]);
  for (const [missionId, neu] of nachMission) {
    const e = await c.aktualisieren<WunschLog>(
      PFADE.wuensche(missionId),
      (alt) => {
        const altListe = alt?.format === 'dnd-wuensche' ? alt.wuensche : [];
        const ids = new Set(altListe.map((w) => w.id));
        if (neu.every((w) => ids.has(w.id))) return null;
        return { format: 'dnd-wuensche', version: 1, wuensche: wuenscheZusammenfuehren(altListe, neu) };
      },
      `DnD: ${name || 'Gerät'} – ${neu.length === 1 ? `möchte: ${neu[0].text.slice(0, 40)}` : `${neu.length} Aktionswünsche`}`,
    );
    const fertig = new Set(neu.map((w) => w.id));
    offenSetzen({ wuensche: offen.wuensche.filter((w) => !fertig.has(w.id)) });
    etagWuensche = undefined;
    if (missionId === zustand.missionId && e.inhalt) setze({ wuensche: wuenscheZusammenfuehren(zustand.wuensche, e.inhalt.wuensche) });
  }

  // Spielstand (nur Spielleitung)
  if (offen.spiel && zustand.spielstand) {
    const lokal = zustand.spielstand;
    const e = await c.aktualisieren<Spielstand>(
      PFADE.spiel(lokal.missionId),
      (alt) => {
        const altS = istSpielstand(alt) ? alt : null;
        const neu = spielstandZusammenfuehren(altS, lokal)!;
        return JSON.stringify(neu) === JSON.stringify(altS) ? null : neu;
      },
      commitNachricht(name, `Spielstand ${lokal.missionId}: ${lokal.szeneId}`),
    );
    if (zustand.spielstand === lokal) offenSetzen({ spiel: false });
    etagSpiel = undefined;
    if (e.inhalt && zustand.spielstand?.missionId === e.inhalt.missionId) {
      setze({ spielstand: spielstandZusammenfuehren(zustand.spielstand, e.inhalt) });
    }
  } else if (offen.spiel) {
    offenSetzen({ spiel: false });
  }
}

/** Liest Spielstand und Wünsche der aktuellen Mission (bedingt mit ETag). */
export async function spielAbfragen(c: GitHubClient): Promise<void> {
  const missionId = zustand.missionId;
  if (!missionId) return;
  const s = await c.lesen<Spielstand>(PFADE.spiel(missionId), etagSpiel);
  if (s.status !== 'unveraendert' && zustand.missionId === missionId) {
    etagSpiel = s.status === 'ok' ? s.etag : undefined;
    const fern = s.status === 'ok' && istSpielstand(s.inhalt) ? s.inhalt : null;
    // Spielleitung behält ungespeicherte eigene Änderungen
    const neu = offen.spiel ? spielstandZusammenfuehren(zustand.spielstand, fern) : fern;
    if (JSON.stringify(neu) !== JSON.stringify(zustand.spielstand)) setze({ spielstand: neu });
  }
  const w = await c.lesen<WunschLog>(PFADE.wuensche(missionId), etagWuensche);
  if (w.status !== 'unveraendert' && zustand.missionId === missionId) {
    etagWuensche = w.status === 'ok' ? w.etag : undefined;
    const fern = w.status === 'ok' && w.inhalt?.format === 'dnd-wuensche' ? w.inhalt.wuensche : [];
    const neu = wuenscheZusammenfuehren(fern, offen.wuensche.filter((x) => x.missionId === missionId));
    if (JSON.stringify(neu) !== JSON.stringify(zustand.wuensche)) setze({ wuensche: neu });
  }
}

/** Nach einem Token-Wechsel alles neu lesen. */
export function spielEtagsVergessen() {
  etagSpiel = undefined;
  etagWuensche = undefined;
}


// ---------- WLAN-Modus ----------

export function abonniereSpiel(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

export function offeneWunschListe(): Aktionswunsch[] {
  return offen.wuensche;
}

export function wuenscheBestaetigt(ids: string[]) {
  const weg = new Set(ids);
  if (!offen.wuensche.some((w) => weg.has(w.id))) return;
  offenSetzen({ wuensche: offen.wuensche.filter((w) => !weg.has(w.id)) });
}

export function wuenscheEmpfangen(missionId: string, liste: Aktionswunsch[], alsHost: boolean) {
  if (alsHost) {
    const bekannt = new Set([...offen.wuensche, ...zustand.wuensche].map((w) => w.id));
    const neu = liste.filter((w) => !bekannt.has(w.id));
    if (neu.length) offenSetzen({ wuensche: [...offen.wuensche, ...neu] });
  }
  if (missionId !== zustand.missionId) return;
  const neu = wuenscheZusammenfuehren(zustand.wuensche, liste);
  if (neu.length !== zustand.wuensche.length) setze({ wuensche: neu });
}

/** Spielstand vom Host (nur Spieler; der Host ist selbst die Spielleitung). */
export function spielstandEmpfangen(missionId: string, s: Spielstand | null) {
  if (missionId !== zustand.missionId || !s) return;
  const neu = spielstandZusammenfuehren(zustand.spielstand, s);
  if (JSON.stringify(neu) !== JSON.stringify(zustand.spielstand)) setze({ spielstand: neu });
}
