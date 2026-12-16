import { useSyncExternalStore } from 'react';
import { PFADE, type GitHubClient } from '../lib/githubSync';
import { ereignisseZusammenfuehren, kampfAuswerten, lebenNachKampf, type KampfEingabe, type KampfEreignis, type KampfLog, type KampfStand } from '../lib/kampf';
import { spezialAuswerten, spezialSchaden, type SpezialStand } from '../lib/spezial';
import { abgeleitet, effekteBeenden, gesamtWerte } from '../lib/werte';
import { BALANCE } from '../data/balance';
import { charakterSpeichern, holeStand, neueId } from './store';

// Kampf-Log der aktuellen Mission (dnd/missionen/<id>/kampf.json): alle hängen nur an, der Stand wird berechnet.
// Eigene Ereignisse wirken sofort lokal und gehen beim nächsten Abgleich hoch (ohne Netz bleiben sie in dnd:kampf-offen:v1).

const KEY = 'dnd:kampf:v1';
const KEY_OFFEN = 'dnd:kampf-offen:v1';
const KEY_FERTIG = 'dnd:kampf-fertig:v1';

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

type MitMission = KampfEreignis & { missionId?: string };
function ohneMission({ missionId: _m, ...rest }: MitMission): KampfEreignis {
  return rest as KampfEreignis;
}

export interface KampfZustand {
  missionId?: string;
  ereignisse: KampfEreignis[];
  stand: KampfStand | null;
  /** laufendes oder letztes Minispiel (Rennen, Labyrinth, Rätsel) aus demselben Log */
  spezial: SpezialStand | null;
}

const gespeichert = lies<{ missionId?: string; ereignisse: KampfEreignis[] }>(KEY, { ereignisse: [] });
let zustand: KampfZustand = { ...gespeichert, stand: kampfAuswerten(gespeichert.ereignisse), spezial: spezialAuswerten(gespeichert.ereignisse) };
let offen: KampfEreignis[] = lies<KampfEreignis[]>(KEY_OFFEN, []);
/** Kämpfe, deren Ende auf diesem Gerät schon verarbeitet ist (Leben übernommen, Effekte beendet) */
const fertig = new Set<string>(lies<string[]>(KEY_FERTIG, []));
let etag: string | undefined;
const hoerer = new Set<() => void>();
const aenderungsHoerer = new Set<() => void>();

function setze(teil: Partial<Omit<KampfZustand, 'stand' | 'spezial'>>) {
  const neu = { ...zustand, ...teil };
  zustand = { ...neu, stand: kampfAuswerten(neu.ereignisse), spezial: spezialAuswerten(neu.ereignisse) };
  schreib(KEY, { missionId: zustand.missionId, ereignisse: zustand.ereignisse });
  nachDemKampf(zustand.stand);
  nachDemSpezial(zustand.spezial);
  for (const h of hoerer) h();
}

export function useKampf(): KampfZustand {
  return useSyncExternalStore(
    (h) => {
      hoerer.add(h);
      return () => hoerer.delete(h);
    },
    () => zustand,
  );
}
export function holeKampf(): KampfZustand {
  return zustand;
}

export function beiKampfAenderung(h: () => void) {
  aenderungsHoerer.add(h);
  return () => aenderungsHoerer.delete(h);
}

export function missionFuerKampf(missionId: string | undefined) {
  if (missionId === zustand.missionId) return;
  etag = undefined;
  setze({ missionId, ereignisse: (offen as MitMission[]).filter((e) => e.missionId === missionId).map(ohneMission) });
}

/** Neues Ereignis (Zeit und ID werden ergänzt). */
export function kampfAktion(e: KampfEingabe): KampfEreignis {
  // Zeit nie vor dem letzten Ereignis, damit die Reihenfolge auch bei schiefen Uhren stimmt
  const letzte = zustand.ereignisse.at(-1)?.zeit;
  let zeit = new Date().toISOString();
  if (letzte && zeit <= letzte) zeit = new Date(new Date(letzte).getTime() + 1).toISOString();
  const voll = { ...e, id: neueId(), zeit, von: holeStand().geraet.id } as KampfEreignis;
  offen = [...offen, { ...voll, missionId: zustand.missionId } as MitMission];
  schreib(KEY_OFFEN, offen);
  setze({ ereignisse: ereignisseZusammenfuehren(zustand.ereignisse, [voll]) });
  for (const h of aenderungsHoerer) h();
  return voll;
}

export function offeneKampfEreignisse(): number {
  return offen.length;
}


export async function kampfHochladen(c: GitHubClient, name: string): Promise<void> {
  const nachMission = new Map<string, MitMission[]>();
  for (const e of offen as MitMission[]) {
    const m = e.missionId ?? zustand.missionId;
    if (!m) continue;
    nachMission.set(m, [...(nachMission.get(m) ?? []), e]);
  }
  for (const [missionId, neuMit] of nachMission) {
    const neu = neuMit.map(ohneMission);
    const r = await c.aktualisieren<KampfLog>(
      PFADE.kampf(missionId),
      (alt) => {
        const altListe = alt?.format === 'dnd-kampf' ? alt.ereignisse : [];
        const ids = new Set(altListe.map((x) => x.id));
        if (neu.every((x) => ids.has(x.id))) return null;
        return { format: 'dnd-kampf', version: 1, ereignisse: ereignisseZusammenfuehren(altListe, neu) };
      },
      `DnD: ${name || 'Gerät'} – Kampf (${neu.length} ${neu.length === 1 ? 'Zug' : 'Züge'})`,
    );
    const ids = new Set(neu.map((x) => x.id));
    offen = offen.filter((x) => !ids.has(x.id));
    schreib(KEY_OFFEN, offen);
    etag = undefined;
    if (missionId === zustand.missionId && r.inhalt) setze({ ereignisse: ereignisseZusammenfuehren(zustand.ereignisse, r.inhalt.ereignisse) });
  }
}

export async function kampfAbfragen(c: GitHubClient): Promise<void> {
  const missionId = zustand.missionId;
  if (!missionId) return;
  const r = await c.lesen<KampfLog>(PFADE.kampf(missionId), etag);
  if (r.status === 'unveraendert' || zustand.missionId !== missionId) return;
  etag = r.status === 'ok' ? r.etag : undefined;
  const fern = r.status === 'ok' && r.inhalt?.format === 'dnd-kampf' ? r.inhalt.ereignisse : [];
  const neu = ereignisseZusammenfuehren(zustand.ereignisse, fern);
  if (neu.length !== zustand.ereignisse.length) setze({ ereignisse: neu });
}

export function kampfEtagVergessen() {
  etag = undefined;
}

/** Nach dem Kampf: eigene Charaktere (auch Testspieler dieses Geräts) übernehmen Leben und verlieren Effekte „bis nach dem nächsten Kampf“. */
function nachDemKampf(s: KampfStand | null) {
  if (!s?.ende || fertig.has(s.kampfId)) return;
  fertig.add(s.kampfId);
  // alte Kämpfe (z. B. beim ersten Laden auf einem neuen Handy) nicht nachträglich anwenden
  const ende = [...zustand.ereignisse].reverse().find((e) => e.art === 'ende' && e.kampfId === s.kampfId);
  if (ende && Date.now() - new Date(ende.zeit).getTime() > 6 * 3600_000) {
    schreib(KEY_FERTIG, [...fertig].slice(-100));
    return;
  }
  schreib(KEY_FERTIG, [...fertig].slice(-100));
  const { daten, geraet } = holeStand();
  for (const c of daten.charaktere) {
    if (c.besitzer !== geraet.id) continue;
    const leben = lebenNachKampf(s, c.id);
    if (leben === undefined) continue;
    charakterSpeichern(effekteBeenden({ ...c, leben }, 'naechsterKampf'));
  }
}

/** Nach einem Rennen: eigene Figuren übernehmen den Schaden durch Verfolger. */
function nachDemSpezial(s: SpezialStand | null) {
  if (!s?.ende || fertig.has(s.id)) return;
  fertig.add(s.id);
  schreib(KEY_FERTIG, [...fertig].slice(-100));
  const ende = [...zustand.ereignisse].reverse().find((e) => e.art === 'spEnde' && e.kampfId === s.id);
  if (ende && Date.now() - new Date(ende.zeit).getTime() > 6 * 3600_000) return;
  const { daten, geraet } = holeStand();
  for (const c of daten.charaktere) {
    if (c.besitzer !== geraet.id) continue;
    const schaden = spezialSchaden(s, c.id);
    if (!schaden) continue;
    const jetzt = c.leben ?? abgeleitet(c, gesamtWerte(c)).leben;
    charakterSpeichern({ ...c, leben: Math.max(BALANCE.lebenNachKampfMin, jetzt - schaden) });
  }
}

// ---------- WLAN-Modus ----------

export function abonniereKampf(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

export function offeneKampfListe(): KampfEreignis[] {
  return (offen as MitMission[]).map(ohneMission);
}

export function kampfBestaetigt(ids: string[]) {
  const weg = new Set(ids);
  if (!offen.some((e) => weg.has(e.id))) return;
  offen = offen.filter((e) => !weg.has(e.id));
  schreib(KEY_OFFEN, offen);
}

export function kampfEmpfangen(missionId: string, liste: KampfEreignis[], alsHost: boolean) {
  if (alsHost) {
    const bekannt = new Set([...offen, ...zustand.ereignisse].map((e) => e.id));
    const neu = liste.filter((e) => !bekannt.has(e.id)).map((e) => ({ ...e, missionId }) as MitMission);
    if (neu.length) {
      offen = [...offen, ...neu];
      schreib(KEY_OFFEN, offen);
    }
  }
  if (missionId !== zustand.missionId) return;
  const neu = ereignisseZusammenfuehren(zustand.ereignisse, liste);
  if (neu.length !== zustand.ereignisse.length) setze({ ereignisse: neu });
}
