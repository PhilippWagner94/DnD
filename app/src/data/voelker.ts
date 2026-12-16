import type { Element, StatId, VolkId } from '../lib/typen';

// Startauswahl der Völker (docs/KONZEPT.md Abschnitt 3.1). Alle Zahlen sind Vorschläge und hier änderbar.

export interface Volk {
  id: VolkId;
  name: string;
  boni: Partial<Record<StatId, number>>;
  /** frei verteilbarer Bonus (Mensch: +1 auf einen Stat nach Wahl) */
  freierBonus?: number;
  resistenzen: Element[];
  schwaechen: Element[];
  besonderheit: string;
}

export const VOELKER: Volk[] = [
  { id: 'mensch', name: 'Mensch', boni: { charisma: 1 }, freierBonus: 1, resistenzen: [], schwaechen: [], besonderheit: 'Lernt schneller: +10 % EP.' },
  { id: 'elf', name: 'Elf', boni: { geschick: 2, wahrnehmung: 1, ausdauer: -1 }, resistenzen: ['pflanzen'], schwaechen: [], besonderheit: 'Sieht im Dunkeln.' },
  { id: 'zwerg', name: 'Zwerg', boni: { ausdauer: 2, staerke: 1, initiative: -1 }, resistenzen: ['feuer', 'schlag'], schwaechen: [], besonderheit: 'Rüstung +1.' },
  { id: 'wolfsmensch', name: 'Wolfsmensch', boni: { wahrnehmung: 2, staerke: 1 }, resistenzen: ['wasser'], schwaechen: [], besonderheit: 'Witterung: spürt versteckte Gegner.' },
  { id: 'katzenmensch', name: 'Katzenmensch', boni: { geschick: 2, initiative: 1, ausdauer: -1 }, resistenzen: [], schwaechen: [], besonderheit: 'Stürzt ohne Schaden, schleicht leise.' },
  { id: 'daemon', name: 'Dämon', boni: { intelligenz: 2, staerke: 1, charisma: -1 }, resistenzen: ['feuer', 'dunkelheit'], schwaechen: ['licht'], besonderheit: 'Kann einmal pro Kampf Furcht auslösen.' },
  { id: 'untoter', name: 'Untoter', boni: { ausdauer: 2, intelligenz: 1, charisma: -1 }, resistenzen: ['dunkelheit', 'stich', 'gift'], schwaechen: ['licht'], besonderheit: 'Braucht keine Rast.' },
  { id: 'ork', name: 'Ork', boni: { staerke: 2, ausdauer: 1, intelligenz: -1 }, resistenzen: ['schlag'], schwaechen: [], besonderheit: 'Wutanfall: einmal pro Kampf mehr Schaden.' },
];

export function volkNachId(id: VolkId | undefined): Volk | undefined {
  return VOELKER.find((v) => v.id === id);
}
