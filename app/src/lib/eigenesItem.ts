import type { Item } from '../data/items';
import type { Element, StatId, WuerfelArt } from './typen';

// Eigene Gegenstände der Spielleitung beim Belohnen (Wunsch Philipp 16.12.): Platz und Wirkung frei wählen.

export type Platz = 'sonstiges' | 'verbrauch' | 'waffe' | 'schild' | 'kopf' | 'brust' | 'beine';

export const PLATZ_NAME: Record<Platz, string> = {
  sonstiges: 'Sonstiges (ohne Wirkung)',
  verbrauch: 'Verbrauchsgegenstand',
  waffe: 'Waffe',
  schild: 'Schild',
  kopf: 'Kopf',
  brust: 'Brust',
  beine: 'Beine',
};

export interface EigenAuswahl {
  platz: Platz;
  wuerfel: WuerfelArt;
  reichweite: number;
  schadensart: Element;
  waffenStat: StatId;
  ruestung: number;
  leben: number;
  /** Stat-Bonus: bei Ausrüstung solange angelegt, beim Verbrauch bis nach dem nächsten Kampf */
  bonusStat?: StatId;
  bonusWert: number;
  /** Waffe: Elementschaden; Rüstung/Schild: Resistenz („Aura“) */
  element?: Element;
  skill?: string;
}

export const EIGEN_START: EigenAuswahl = { platz: 'sonstiges', wuerfel: 'W6', reichweite: 1, schadensart: 'schnitt', waffenStat: 'staerke', ruestung: 1, leben: 8, bonusWert: 1 };

/** Baut den Gegenstand; `undefined` = einfacher Text-Gegenstand ohne Wirkung. */
export function eigenesItemBauen(name: string, a: EigenAuswahl, id: string): Item | undefined {
  const n = name.trim();
  if (!n || a.platz === 'sonstiges') return undefined;
  const boni = a.bonusStat && a.bonusWert ? { [a.bonusStat]: a.bonusWert } : undefined;
  const basis = { id, name: n, eigen: true as const, ...(boni && a.platz !== 'verbrauch' ? { boni } : {}), ...(a.skill && a.platz !== 'verbrauch' ? { skill: a.skill } : {}) };
  if (a.platz === 'verbrauch') {
    return { ...basis, typ: 'sonstiges', verbrauch: { ...(a.leben ? { leben: a.leben } : {}), ...(a.bonusStat && a.bonusWert ? { stat: a.bonusStat, wert: a.bonusWert } : {}) } };
  }
  if (a.platz === 'waffe') {
    const fern = a.reichweite > 2;
    return { ...basis, typ: 'waffe', art: fern ? 'fern' : 'einhand', wuerfel: a.wuerfel, bonus: 0, schadensart: a.schadensart, stat: a.waffenStat, reichweite: a.reichweite, ...(a.element ? { element: a.element } : {}) };
  }
  return { ...basis, typ: 'ruestung', slot: a.platz, ruestung: a.ruestung, ...(a.element ? { resistenzen: [a.element] } : {}) };
}
