import { STATS } from '../data/balance';
import type { StatId, Wurf, WuerfelArt, WurfProbe } from './typen';

// Würfel und Proben (docs/KONZEPT.md Abschnitte 9, 16, 20).
// Der Wurf entsteht auf dem Gerät des Würfelnden (fairer Zufall aus crypto) und wird sofort ins Log geschrieben.

export const WUERFEL: { art: WuerfelArt; seiten: number }[] = [
  { art: 'W20', seiten: 20 },
  { art: 'W6', seiten: 6 },
  { art: 'W4', seiten: 4 },
  { art: 'W8', seiten: 8 },
  { art: 'W100', seiten: 100 },
];

export function seiten(art: WuerfelArt): number {
  return WUERFEL.find((w) => w.art === art)!.seiten;
}

/** Zufallszahl in [0, 1) aus crypto (gleichverteilt, nicht vorhersagbar). */
export function cryptoZufall(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

export function augen(art: WuerfelArt, zufall: () => number = cryptoZufall): number {
  return 1 + Math.floor(zufall() * seiten(art));
}

/** Probe auswerten: gesamt = Wurf + Stat/2 (abgerundet). 20 ist immer Erfolg, 1 immer Misserfolg. */
export function probeAuswerten(wurf: number, p: WurfProbe): { gesamt: number; erfolg: boolean; kritisch: boolean; patzer: boolean } {
  const gesamt = wurf + Math.floor(p.statWert / 2);
  const kritisch = wurf === 20;
  const patzer = wurf === 1;
  return { gesamt, erfolg: kritisch || (!patzer && gesamt >= p.schwierigkeit), kritisch, patzer };
}

export interface WurfEingabe {
  wuerfel: WuerfelArt;
  missionId: string;
  wer: string;
  name: string;
  geraet: string;
  modus?: 'vorteil' | 'nachteil';
  probe?: WurfProbe;
  anlass?: string;
  verdeckt?: boolean;
  istTest?: boolean;
  gesteuertVon?: 'spielleitung';
  /** nur im Testmodus: Ergebnis vorgeben */
  festgelegt?: number;
  /** Antwort auf eine Probe-Anfrage der Spielleitung */
  anfrageId?: string;
}

/** Erzeugt einen vollständigen Wurf. */
export function wuerfeln(e: WurfEingabe, id: string, jetzt = new Date(), zufall: () => number = cryptoZufall): Wurf {
  const max = seiten(e.wuerfel);
  let alle: number[];
  if (e.festgelegt !== undefined) {
    alle = [Math.min(max, Math.max(1, Math.round(e.festgelegt)))];
  } else {
    alle = [augen(e.wuerfel, zufall)];
    if (e.modus) alle.push(augen(e.wuerfel, zufall));
  }
  const ergebnis = e.modus === 'nachteil' ? Math.min(...alle) : Math.max(...alle);
  const w: Wurf = {
    id,
    zeit: jetzt.toISOString(),
    missionId: e.missionId,
    wer: e.wer,
    name: e.name,
    geraet: e.geraet,
    wuerfel: e.wuerfel,
    ergebnis,
  };
  if (alle.length > 1) w.augen = alle;
  if (e.modus && e.festgelegt === undefined) w.modus = e.modus;
  if (e.anlass?.trim()) w.anlass = e.anlass.trim();
  if (e.verdeckt) w.verdeckt = true;
  if (e.istTest) w.istTest = true;
  if (e.gesteuertVon) w.gesteuertVon = e.gesteuertVon;
  if (e.festgelegt !== undefined) w.festgelegt = true;
  if (e.anfrageId) w.anfrageId = e.anfrageId;
  if (e.probe && e.wuerfel === 'W20') {
    w.probe = e.probe;
    Object.assign(w, probeAuswerten(ergebnis, e.probe));
  }
  return w;
}

/** Kurztext für Log und Einblendung, z. B. „W20: 14 + 3 = 17 gegen 12 → Erfolg“. */
export function wurfText(w: Wurf): string {
  const teile = [`${w.wuerfel}: ${w.ergebnis}`];
  if (w.augen) teile[0] += ` (${w.augen.join(' / ')}, ${w.modus === 'nachteil' ? 'Nachteil' : 'Vorteil'})`;
  if (w.probe && w.gesamt !== undefined) {
    const stat = STATS.find((s) => s.id === w.probe!.stat)?.name ?? w.probe.stat;
    teile.push(`+ ${Math.floor(w.probe.statWert / 2)} (${stat}) = ${w.gesamt} gegen ${w.probe.schwierigkeit}`);
  }
  return teile.join(' ');
}

export function wurfUrteil(w: Wurf): { text: string; art: 'kritisch' | 'erfolg' | 'misserfolg' | 'patzer' } | null {
  if (w.erfolg === undefined) {
    if (w.wuerfel === 'W20' && w.ergebnis === 20) return { text: 'Kritisch!', art: 'kritisch' };
    if (w.wuerfel === 'W20' && w.ergebnis === 1) return { text: 'Patzer!', art: 'patzer' };
    return null;
  }
  if (w.kritisch) return { text: 'Kritischer Erfolg!', art: 'kritisch' };
  if (w.patzer) return { text: 'Patzer!', art: 'patzer' };
  return w.erfolg ? { text: 'Erfolg', art: 'erfolg' } : { text: 'Misserfolg', art: 'misserfolg' };
}

/** Neue Würfe anderer Geräte, die noch nicht eingeblendet wurden. */
export function neueFremdeWuerfe(log: Wurf[], gesehen: Set<string>, geraetId: string): Wurf[] {
  return log.filter((w) => !gesehen.has(w.id) && w.geraet !== geraetId && !w.verdeckt);
}

/** Log-Ansicht: neueste zuerst, verdeckte nur für die Spielleitung. Testwürfe sieht jeder (mit „Test“ gekennzeichnet). */
export function sichtbareWuerfe(log: Wurf[], opt: { istSpielleitung: boolean; anzahl?: number }): Wurf[] {
  return [...log]
    .filter((w) => opt.istSpielleitung || !w.verdeckt)
    .sort((a, b) => b.zeit.localeCompare(a.zeit) || b.id.localeCompare(a.id))
    .slice(0, opt.anzahl ?? 50);
}

export const SCHWIERIGKEITEN: { wert: number; name: string }[] = [
  { wert: 8, name: 'leicht' },
  { wert: 12, name: 'mittel' },
  { wert: 16, name: 'schwer' },
  { wert: 20, name: 'extrem' },
];

export function statName(id: StatId): string {
  return STATS.find((s) => s.id === id)?.name ?? id;
}
