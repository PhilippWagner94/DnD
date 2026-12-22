import type { Item } from '../data/items';
import type { Element, StatId, WuerfelArt } from './typen';

// Gegenstände der Spielleitung beim Belohnen: selbst erfunden (Wunsch Philipp 16.12.) oder ein vorhandener
// Gegenstand mit angepassten Werten (22.12.). Platz, Werte und Wirkung sind frei wählbar.

export type Platz = 'sonstiges' | 'verbrauch' | 'waffe' | 'schild' | 'kopf' | 'brust' | 'beine' | 'schmuck';

export const PLATZ_NAME: Record<Platz, string> = {
  sonstiges: 'Sonstiges (ohne Wirkung)',
  verbrauch: 'Verbrauchsgegenstand',
  waffe: 'Waffe',
  schild: 'Schild',
  kopf: 'Kopf',
  brust: 'Brust',
  beine: 'Beine',
  schmuck: 'Schmuck',
};

export interface EigenAuswahl {
  platz: Platz;
  wuerfel: WuerfelArt;
  /** Waffe: fester Zuschlag auf den Schaden */
  schadenBonus: number;
  reichweite: number;
  schadensart: Element;
  waffenStat: StatId;
  ruestung: number;
  leben: number;
  /** Ausrüstung: Stat-Boni, solange angelegt (auch mehrere, auch negativ) */
  boni: Partial<Record<StatId, number>>;
  /** Verbrauch: Stat-Bonus bis nach dem nächsten Kampf */
  bonusStat?: StatId;
  bonusWert: number;
  /** Waffe: Elementschaden; Rüstung/Schild: Resistenz („Aura“) */
  element?: Element;
  skill?: string;
}

export const EIGEN_START: EigenAuswahl = {
  platz: 'sonstiges',
  wuerfel: 'W6',
  schadenBonus: 0,
  reichweite: 1,
  schadensart: 'schnitt',
  waffenStat: 'staerke',
  ruestung: 1,
  leben: 8,
  boni: {},
  bonusWert: 1,
};

function platzVon(i: Item): Platz {
  if (i.typ === 'waffe') return 'waffe';
  if (i.typ === 'ruestung') return i.slot;
  return i.verbrauch ? 'verbrauch' : 'sonstiges';
}

/** Feste Werte eines vorhandenen Gegenstands als Startpunkt zum Anpassen. */
export function auswahlAusItem(i: Item): EigenAuswahl {
  const a: EigenAuswahl = { ...EIGEN_START, platz: platzVon(i), boni: { ...i.boni }, skill: i.skill };
  if (i.typ === 'waffe') return { ...a, wuerfel: i.wuerfel, schadenBonus: i.bonus, reichweite: i.reichweite, schadensart: i.schadensart, waffenStat: i.stat, element: i.element };
  if (i.typ === 'ruestung') return { ...a, ruestung: i.ruestung, element: i.resistenzen?.[0] };
  return { ...a, leben: i.verbrauch?.leben ?? 0, bonusStat: i.verbrauch?.stat, bonusWert: i.verbrauch?.wert ?? 1 };
}

/**
 * Baut den Gegenstand; `undefined` = einfacher Text-Gegenstand ohne Wirkung. Mit `vorlage` (gleicher Platz) bleiben deren
 * übrige Eigenschaften erhalten (Zweihand, Nachladen, schwere Rüstung …) und damit auch, welche Klassen ihn tragen dürfen.
 */
export function eigenesItemBauen(name: string, a: EigenAuswahl, id: string, vorlage?: Item): Item | undefined {
  const n = name.trim();
  if (!n || a.platz === 'sonstiges') return undefined;
  const basis = { id, name: n, eigen: true as const };
  const merkmal = vorlage?.seltenheit ? { seltenheit: vorlage.seltenheit } : {};
  if (a.platz === 'verbrauch') {
    return { ...basis, typ: 'sonstiges', verbrauch: { ...(a.leben ? { leben: a.leben } : {}), ...(a.bonusStat && a.bonusWert ? { stat: a.bonusStat, wert: a.bonusWert } : {}) } };
  }
  const boni = Object.fromEntries(Object.entries(a.boni).filter(([, w]) => w));
  const wirkung = { ...(Object.keys(boni).length ? { boni } : {}), ...(a.skill ? { skill: a.skill } : {}) };
  const v = vorlage && platzVon(vorlage) === a.platz ? vorlage : undefined;
  if (a.platz === 'waffe') {
    const alt = v?.typ === 'waffe' ? v : undefined;
    return {
      ...(alt ? { id, name: n, ...merkmal, ...(alt.nachladen ? { nachladen: true } : {}) } : basis),
      ...wirkung,
      typ: 'waffe',
      art: alt?.art ?? (a.reichweite > 2 ? 'fern' : 'einhand'),
      wuerfel: a.wuerfel,
      bonus: a.schadenBonus,
      schadensart: a.schadensart,
      stat: a.waffenStat,
      reichweite: a.reichweite,
      ...(a.element ? { element: a.element } : {}),
    };
  }
  const alt = v?.typ === 'ruestung' ? v : undefined;
  return {
    ...(alt ? { id, name: n, ...merkmal, ...(alt.bewegung ? { bewegung: alt.bewegung } : {}) } : basis),
    ...wirkung,
    typ: 'ruestung',
    slot: a.platz,
    ruestung: a.platz === 'schmuck' ? (alt?.ruestung ?? 0) : a.ruestung,
    // unveränderte erste Resistenz: weitere der Vorlage bleiben auch
    ...(a.element ? { resistenzen: alt?.resistenzen?.[0] === a.element ? alt.resistenzen : [a.element] } : {}),
  };
}
