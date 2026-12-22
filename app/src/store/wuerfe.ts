import { useSyncExternalStore } from 'react';
import { PFADE, type GitHubClient } from '../lib/githubSync';
import { wuerfeZusammenfuehren } from '../lib/merge';
import type { Wurf, WuerfelLog } from '../lib/typen';
import { neueFremdeWuerfe, wuerfeln, type WurfEingabe } from '../lib/wuerfel';
import { neueId } from './store';

// Würfel-Log der aktuellen Mission (dnd/missionen/<id>/wuerfe.json): nur anhängen, nie ändern.
// Verdeckte Würfe der Spielleitung bleiben auf ihrem Gerät. Neue Würfe anderer Geräte werden groß eingeblendet.

const KEY_LOG = 'dnd:wuerfe:v1';
const KEY_OFFEN = 'dnd:wurf-offen:v1';
const KEY_VERDECKT = 'dnd:verdeckt:v1';

/** Mission-ID für Würfe außerhalb einer Mission */
export const OHNE_MISSION = 'frei';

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
    /* voll: Log ist nur ein Zwischenspeicher */
  }
}

interface WuerfeZustand {
  missionId: string;
  /** gemeinsames Log (aus dem Repo und eigene noch nicht hochgeladene) */
  log: Wurf[];
  /** eigene verdeckte Würfe (nur Spielleitung) */
  verdeckt: Wurf[];
  /** Würfe anderer, die gerade groß angezeigt werden sollen */
  warteschlange: Wurf[];
}

const gespeichert = lies<{ missionId: string; log: Wurf[] }>(KEY_LOG, { missionId: OHNE_MISSION, log: [] });
let zustand: WuerfeZustand = { ...gespeichert, verdeckt: lies<Wurf[]>(KEY_VERDECKT, []), warteschlange: [] };
let offen: Wurf[] = lies<Wurf[]>(KEY_OFFEN, []);
const gesehen = new Set<string>(zustand.log.map((w) => w.id));
let etag: string | undefined;
let geladen = false;
let letzteZeit = 0;
const hoerer = new Set<() => void>();

function setze(teil: Partial<WuerfeZustand>) {
  zustand = { ...zustand, ...teil };
  if ('log' in teil || 'missionId' in teil) schreib(KEY_LOG, { missionId: zustand.missionId, log: zustand.log.slice(-300) });
  for (const h of hoerer) h();
}

export function useWuerfe(): WuerfeZustand {
  return useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => hoerer.delete(h);
    },
    () => zustand,
  );
}

/** Wechsel der Mission: anderes Log. Alte Würfe werden nicht eingeblendet. */
export function missionFuerWuerfe(missionId: string | undefined) {
  const id = missionId ?? OHNE_MISSION;
  if (id === zustand.missionId) return;
  etag = undefined;
  geladen = false;
  setze({ missionId: id, log: offen.filter((w) => w.missionId === id), warteschlange: [] });
}

/** Würfelt und trägt den Wurf sofort ins lokale Log ein. Offene Würfe lädt `wuerfeHochladen` hoch. */
export function wurfAusfuehren(e: Omit<WurfEingabe, 'missionId'>): Wurf {
  // Zwei Würfe im selben Moment (Angriff + Schaden) behalten ihre Reihenfolge im Verlauf
  letzteZeit = Math.max(Date.now(), letzteZeit + 1);
  const w = wuerfeln({ ...e, missionId: zustand.missionId }, neueId(), new Date(letzteZeit));
  gesehen.add(w.id);
  if (w.verdeckt) {
    const verdeckt = [...zustand.verdeckt, w].slice(-200);
    schreib(KEY_VERDECKT, verdeckt);
    setze({ verdeckt });
  } else {
    offen = [...offen, w];
    schreib(KEY_OFFEN, offen);
    setze({ log: wuerfeZusammenfuehren(zustand.log, [w]) });
  }
  return w;
}

export function offeneWuerfe(): number {
  return offen.length;
}

/** Hängt offene Würfe an das Log im Repo an (bei Konflikt neu lesen und wiederholen). */
export async function wuerfeHochladen(c: GitHubClient, name: string): Promise<void> {
  const nachMission = new Map<string, Wurf[]>();
  for (const w of offen) nachMission.set(w.missionId, [...(nachMission.get(w.missionId) ?? []), w]);
  for (const [missionId, neu] of nachMission) {
    const e = await c.aktualisieren<WuerfelLog>(
      PFADE.wuerfe(missionId),
      (alt) => {
        const altLog = alt?.format === 'dnd-wuerfe' ? alt.wuerfe : [];
        const ids = new Set(altLog.map((w) => w.id));
        if (neu.every((w) => ids.has(w.id))) return null;
        return { format: 'dnd-wuerfe', version: 1, wuerfe: wuerfeZusammenfuehren(altLog, neu) };
      },
      `DnD: ${name || 'Gerät'} – ${neu.length === 1 ? `würfelt ${neu[0].wuerfel}: ${neu[0].ergebnis}` : `${neu.length} Würfe`}`,
    );
    const fertig = new Set(neu.map((w) => w.id));
    offen = offen.filter((w) => !fertig.has(w.id));
    schreib(KEY_OFFEN, offen);
    etag = undefined;
    if (missionId === zustand.missionId && e.inhalt) setze({ log: wuerfeZusammenfuehren(zustand.log, e.inhalt.wuerfe) });
  }
}

/** Liest das Log der aktuellen Mission (bedingt mit ETag) und stellt neue fremde Würfe in die Einblendung. */
export async function wuerfeAbfragen(c: GitHubClient, geraetId: string): Promise<void> {
  const r = await c.lesen<WuerfelLog>(PFADE.wuerfe(zustand.missionId), etag);
  if (r.status === 'unveraendert') return;
  const fern = r.status === 'ok' && r.inhalt?.format === 'dnd-wuerfe' ? r.inhalt.wuerfe : [];
  etag = r.status === 'ok' ? r.etag : undefined;
  const log = wuerfeZusammenfuehren(zustand.log, fern);
  // beim ersten Laden nichts einblenden, nur merken
  const neu = geladen ? neueFremdeWuerfe(log, gesehen, geraetId) : [];
  for (const w of log) gesehen.add(w.id);
  geladen = true;
  setze({ log, warteschlange: [...zustand.warteschlange, ...neu].slice(-5) });
}

/** Erste Einblendung schließen. */
export function einblendungWeiter() {
  setze({ warteschlange: zustand.warteschlange.slice(1) });
}

// ---------- WLAN-Modus ----------

export function holeWuerfe(): WuerfeZustand {
  return zustand;
}

export function abonniereWuerfe(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

export function offeneWurfListe(): Wurf[] {
  return offen;
}

/** Der Host hat die Würfe übernommen. */
export function wuerfeBestaetigt(ids: string[]) {
  const weg = new Set(ids);
  if (!offen.some((w) => weg.has(w.id))) return;
  offen = offen.filter((w) => !weg.has(w.id));
  schreib(KEY_OFFEN, offen);
}

/** Würfe über WLAN empfangen. Der Host merkt sich neue Würfe zum Hochladen. */
export function wuerfeEmpfangen(missionId: string, liste: Wurf[], opt: { alsHost: boolean; geraetId: string }) {
  if (opt.alsHost) {
    const bekannt = new Set([...offen, ...zustand.log].map((w) => w.id));
    const neu = liste.filter((w) => !bekannt.has(w.id) && !w.verdeckt);
    if (neu.length) {
      offen = [...offen, ...neu];
      schreib(KEY_OFFEN, offen);
    }
  }
  if (missionId !== zustand.missionId) return;
  const log = wuerfeZusammenfuehren(zustand.log, liste);
  if (log.length === zustand.log.length) return;
  const neu = geladen ? neueFremdeWuerfe(log, gesehen, opt.geraetId) : [];
  for (const w of log) gesehen.add(w.id);
  geladen = true;
  setze({ log, warteschlange: [...zustand.warteschlange, ...neu].slice(-5) });
}
