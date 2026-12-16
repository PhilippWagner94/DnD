import type { KlasseId, StatId } from '../lib/typen';

// Startauswahl der Klassen (docs/KONZEPT.md Abschnitt 3.2). Die Klassenfarbe erscheint als Ring um das Porträt.

export interface Klasse {
  id: KlasseId;
  name: string;
  rolle: string;
  /** Haupt-Stats; bekommen den Klassen-Bonus */
  haupt: StatId[];
  boni: Partial<Record<StatId, number>>;
  waffen: string;
  farbe: string;
  /** Grundleben und Grundmana der Klasse */
  leben: number;
  mana: number;
}

export const KLASSEN: Klasse[] = [
  { id: 'krieger', name: 'Krieger', rolle: 'Frontkämpfer, hält aus', haupt: ['staerke', 'ausdauer'], boni: { staerke: 2, ausdauer: 1 }, waffen: 'Schwert, Axt, Hammer, Schilde', farbe: '#c0392b', leben: 14, mana: 0 },
  { id: 'magier', name: 'Magier', rolle: 'Schaden, Elemente', haupt: ['intelligenz'], boni: { intelligenz: 3 }, waffen: 'Stab, Buch', farbe: '#8e44ad', leben: 6, mana: 10 },
  { id: 'bogenschuetze', name: 'Bogenschütze', rolle: 'Fernkampf, Spähen', haupt: ['geschick', 'wahrnehmung'], boni: { geschick: 2, wahrnehmung: 1 }, waffen: 'Bogen, Armbrust, Schleuder', farbe: '#27ae60', leben: 10, mana: 0 },
  { id: 'heiler', name: 'Heiler', rolle: 'Heilung, Wiederbeleben', haupt: ['glauben'], boni: { glauben: 3 }, waffen: 'Stab, Buch, leichte Rüstung', farbe: '#e8d9a8', leben: 8, mana: 8 },
  { id: 'schurke', name: 'Schurke', rolle: 'Überraschungsangriff, Fallen, Schlösser', haupt: ['geschick', 'initiative'], boni: { geschick: 2, initiative: 1 }, waffen: 'Dolch, Pistole', farbe: '#5d6168', leben: 9, mana: 0 },
  { id: 'barde', name: 'Barde', rolle: 'Buffs, Reden, Rätsel helfen', haupt: ['charisma'], boni: { charisma: 3 }, waffen: 'Dolch, Instrument', farbe: '#e67e22', leben: 8, mana: 4 },
  { id: 'beschwoerer', name: 'Beschwörer', rolle: 'Ruft Verbündete und Fallen, nutzt die Umgebung', haupt: ['intelligenz', 'glauben'], boni: { intelligenz: 2, glauben: 1 }, waffen: 'Stab, Buch', farbe: '#16a085', leben: 7, mana: 8 },
];

export function klasseNachId(id: KlasseId | undefined): Klasse | undefined {
  return KLASSEN.find((k) => k.id === id);
}
