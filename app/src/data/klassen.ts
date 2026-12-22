import type { KlasseId, StatId, WuerfelArt } from '../lib/typen';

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
  /** Wert, der das Mana bestimmt; ohne Angabe der höhere aus Intelligenz und Glauben */
  manaStat?: StatId;
  /** Grundangriff im Kampf (bis Waffen in Phase 6 kommen): Trefferwurf über `stat`, Schaden = Würfel + Stat/3 */
  angriff: { name: string; stat: StatId; wuerfel: WuerfelArt; reichweite: number };
  /** kann im Kampf heilen (W6 + Stat/3) */
  heilt?: StatId;
}

export const KLASSEN: Klasse[] = [
  { id: 'krieger', name: 'Krieger', rolle: 'Frontkämpfer, hält aus', haupt: ['staerke', 'ausdauer'], boni: { staerke: 2, ausdauer: 1 }, waffen: 'Schwert, Axt, Hammer, Schilde', farbe: '#c0392b', leben: 14, mana: 0, angriff: { name: 'Schwerthieb', stat: 'staerke', wuerfel: 'W6', reichweite: 1 } },
  { id: 'magier', name: 'Magier', rolle: 'Schaden, Elemente', haupt: ['intelligenz'], boni: { intelligenz: 3 }, waffen: 'Stab, Buch', farbe: '#8e44ad', leben: 6, mana: 10, angriff: { name: 'Zauber', stat: 'intelligenz', wuerfel: 'W6', reichweite: 5 } },
  { id: 'bogenschuetze', name: 'Bogenschütze', rolle: 'Fernkampf, Spähen', haupt: ['geschick', 'wahrnehmung'], boni: { geschick: 2, wahrnehmung: 1 }, waffen: 'Bogen, Armbrust, Schleuder', farbe: '#27ae60', leben: 10, mana: 0, angriff: { name: 'Pfeil', stat: 'geschick', wuerfel: 'W6', reichweite: 6 } },
  { id: 'heiler', name: 'Heiler', rolle: 'Heilung, Wiederbeleben', haupt: ['glauben'], boni: { glauben: 3 }, waffen: 'Stab, Buch, leichte Rüstung', farbe: '#e8d9a8', leben: 8, mana: 8, angriff: { name: 'Stabschlag', stat: 'staerke', wuerfel: 'W4', reichweite: 1 }, heilt: 'glauben' },
  { id: 'schurke', name: 'Schurke', rolle: 'Überraschungsangriff, Fallen, Schlösser', haupt: ['geschick', 'initiative'], boni: { geschick: 2, initiative: 1 }, waffen: 'Dolch, Pistole', farbe: '#5d6168', leben: 9, mana: 0, angriff: { name: 'Dolchstich', stat: 'geschick', wuerfel: 'W4', reichweite: 1 } },
  { id: 'barde', name: 'Barde', rolle: 'Buffs, Reden, Rätsel helfen', haupt: ['charisma'], boni: { charisma: 3 }, waffen: 'Dolch, Instrument', farbe: '#e67e22', leben: 8, mana: 4, manaStat: 'charisma', angriff: { name: 'Dolch', stat: 'geschick', wuerfel: 'W4', reichweite: 1 } },
  { id: 'beschwoerer', name: 'Beschwörer', rolle: 'Ruft Verbündete und Fallen, nutzt die Umgebung', haupt: ['intelligenz', 'glauben'], boni: { intelligenz: 2, glauben: 1 }, waffen: 'Stab, Buch', farbe: '#16a085', leben: 7, mana: 8, angriff: { name: 'Beschworener Geist', stat: 'intelligenz', wuerfel: 'W4', reichweite: 4 } },
];

export function klasseNachId(id: KlasseId | undefined): Klasse | undefined {
  return KLASSEN.find((k) => k.id === id);
}
