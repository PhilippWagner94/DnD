import type { Element, WuerfelArt } from '../lib/typen';
import { GEGNER, type GegnerId } from './bilder';

// Kampfwerte der Gegner (KONZEPT Abschnitte 6 und 16). Alles hier darf nach dem ersten Spielabend frei geändert werden.

export interface GegnerWerte {
  id: GegnerId;
  name: string;
  leben: number;
  /** Treffer gegen diesen Gegner: W20 + Stat/2 ≥ verteidigung */
  verteidigung: number;
  /** wird vom Schaden abgezogen (mind. 1 Schaden) */
  ruestung: number;
  /** Bonus auf den eigenen Trefferwurf (W20 + angriff) */
  angriff: number;
  schaden: WuerfelArt;
  schadenBonus: number;
  schadensart: Element;
  /** Felder (1 = Nahkampf, auch diagonal) */
  reichweite: number;
  bewegung: number;
  initiative: number;
  /** EP für die Gruppe, wenn besiegt */
  ep: number;
  resistenzen?: Element[];
  schwaechen?: Element[];
}

const W: Omit<GegnerWerte, 'name'>[] = [
  { id: 'raeuber_nahkampf', leben: 12, verteidigung: 10, ruestung: 0, angriff: 3, schaden: 'W6', schadenBonus: 0, schadensart: 'schnitt', reichweite: 1, bewegung: 4, initiative: 2, ep: 15 },
  { id: 'raeuber_fernkampf', leben: 9, verteidigung: 9, ruestung: 0, angriff: 3, schaden: 'W6', schadenBonus: 0, schadensart: 'stich', reichweite: 6, bewegung: 3, initiative: 3, ep: 15 },
  { id: 'schwertrobbe', leben: 10, verteidigung: 10, ruestung: 1, angriff: 3, schaden: 'W6', schadenBonus: 0, schadensart: 'stich', reichweite: 1, bewegung: 5, initiative: 4, ep: 20, resistenzen: ['wasser'] },
  { id: 'yeti', leben: 40, verteidigung: 11, ruestung: 1, angriff: 5, schaden: 'W8', schadenBonus: 2, schadensart: 'schlag', reichweite: 1, bewegung: 4, initiative: 1, ep: 80, resistenzen: ['wasser'], schwaechen: ['feuer'] },
];

export const GEGNER_WERTE: Record<GegnerId, GegnerWerte> = Object.fromEntries(W.map((g) => [g.id, { ...g, name: GEGNER[g.id].name }])) as Record<GegnerId, GegnerWerte>;
