import type { Element, KlasseId, StatId, WuerfelArt } from '../lib/typen';
import { STATS } from './balance';
import { skillNachId } from './skills';

// Gegenstände, Waffen, Rüstung (KONZEPT Abschnitt 12, Excel-Blatt „Waffen“). Alle Zahlen sind Vorschläge und hier änderbar.
// Schaden = Würfel + Bonus + Stat/3 − Rüstung des Ziels (mind. 1). Schadensarten: Stich, Schnitt (doppelt gegen Rüstung 0),
// Schlag (ignoriert Rüstung), Magie; dazu optional ein Element (z. B. Frostdolch: Wasser).

export type WaffenArt = 'einhand' | 'zweihand' | 'fern' | 'magie' | 'instrument';
export type Slot = 'waffe' | 'schild' | 'kopf' | 'brust' | 'beine';

export const SLOT_NAME: Record<Slot, string> = { waffe: 'Waffe', schild: 'Schild', kopf: 'Kopf', brust: 'Brust', beine: 'Beine' };

interface ItemBasis {
  id: string;
  name: string;
  hinweis?: string;
  /** Wirkung, solange angelegt: Stat-Boni */
  boni?: Partial<Record<StatId, number>>;
  /** Wirkung, solange angelegt: zusätzlicher Skill (ID aus data/skills.ts) */
  skill?: string;
  /** von der Spielleitung selbst erstellt: jede Klasse darf ihn tragen */
  eigen?: true;
}

/** Verbrauchsgegenstand: einmal benutzen */
export interface Verbrauch {
  leben?: number;
  stat?: StatId;
  wert?: number;
}

export interface Waffe extends ItemBasis {
  typ: 'waffe';
  art: WaffenArt;
  wuerfel: WuerfelArt;
  bonus: number;
  schadensart: Element;
  element?: Element;
  stat: StatId;
  reichweite: number;
  /** nach dem Schuss eine Runde nachladen */
  nachladen?: boolean;
}

export interface Ruestung extends ItemBasis {
  typ: 'ruestung';
  slot: Exclude<Slot, 'waffe'>;
  ruestung: number;
  resistenzen?: Element[];
  /** Abzug auf Bewegung (schwere Rüstung) */
  bewegung?: number;
}

export interface Sonstiges extends ItemBasis {
  typ: 'sonstiges';
  verbrauch?: Verbrauch;
}

export type Item = Waffe | Ruestung | Sonstiges;

export const ITEMS: Item[] = [
  // Einhand
  { id: 'schwert', name: 'Schwert', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 0, schadensart: 'schnitt', stat: 'staerke', reichweite: 1 },
  { id: 'axt', name: 'Axt', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 1, schadensart: 'schnitt', stat: 'staerke', reichweite: 1 },
  { id: 'hammer', name: 'Hammer', typ: 'waffe', art: 'einhand', wuerfel: 'W4', bonus: 1, schadensart: 'schlag', stat: 'staerke', reichweite: 1 },
  { id: 'dolch', name: 'Dolch', typ: 'waffe', art: 'einhand', wuerfel: 'W4', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 1 },
  { id: 'frostdolch', name: 'Frostdolch', typ: 'waffe', art: 'einhand', wuerfel: 'W4', bonus: 2, schadensart: 'stich', element: 'wasser', stat: 'geschick', reichweite: 1, hinweis: 'Fund aus dem Eislabyrinth' },
  { id: 'kraehendolch', name: 'Krähendolch', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 1, boni: { initiative: 1 }, hinweis: 'gehörte Krall' },
  { id: 'glockenhammer', name: 'Glockenhammer', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 2, schadensart: 'schlag', stat: 'staerke', reichweite: 1, hinweis: 'summt leise' },
  // Zweihand
  { id: 'kampfstab', name: 'Kampfstab', typ: 'waffe', art: 'zweihand', wuerfel: 'W6', bonus: 0, schadensart: 'schlag', stat: 'staerke', reichweite: 1 },
  { id: 'speer', name: 'Speer', typ: 'waffe', art: 'zweihand', wuerfel: 'W6', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 2 },
  { id: 'kriegshammer', name: 'Kriegshammer', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 0, schadensart: 'schlag', stat: 'staerke', reichweite: 1 },
  { id: 'zweihaender', name: 'Zweihänder', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 1, schadensart: 'schnitt', stat: 'staerke', reichweite: 1 },
  // Fernkampf
  { id: 'bogen', name: 'Bogen', typ: 'waffe', art: 'fern', wuerfel: 'W6', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 6 },
  { id: 'geweihbogen', name: 'Geweihbogen', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 0, schadensart: 'stich', element: 'pflanzen', stat: 'geschick', reichweite: 6, hinweis: 'aus dem Geweih des Hollerkönigs' },
  { id: 'armbrust', name: 'Armbrust', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 6, nachladen: true },
  { id: 'schleuder', name: 'Steinschleuder', typ: 'waffe', art: 'fern', wuerfel: 'W4', bonus: 0, schadensart: 'schlag', stat: 'geschick', reichweite: 4 },
  { id: 'pistole', name: 'Repetierpistole', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 1, schadensart: 'stich', stat: 'geschick', reichweite: 4, nachladen: true },
  // Magie
  { id: 'stab', name: 'Magierstab', typ: 'waffe', art: 'magie', wuerfel: 'W6', bonus: 0, schadensart: 'magie', stat: 'intelligenz', reichweite: 5 },
  { id: 'buch', name: 'Zauberbuch', typ: 'waffe', art: 'magie', wuerfel: 'W4', bonus: 1, schadensart: 'magie', stat: 'intelligenz', reichweite: 4 },
  { id: 'heilstab', name: 'Heilerstab', typ: 'waffe', art: 'magie', wuerfel: 'W4', bonus: 0, schadensart: 'licht', stat: 'glauben', reichweite: 3 },
  { id: 'laute', name: 'Laute', typ: 'waffe', art: 'instrument', wuerfel: 'W4', bonus: 0, schadensart: 'magie', stat: 'charisma', reichweite: 3, hinweis: 'Misstöne schmerzen' },
  // Schilde
  { id: 'holzschild', name: 'Holzschild', typ: 'ruestung', slot: 'schild', ruestung: 1 },
  { id: 'stahlschild', name: 'Stahlschild', typ: 'ruestung', slot: 'schild', ruestung: 2, bewegung: -1 },
  { id: 'turmschild', name: 'Turmschild', typ: 'ruestung', slot: 'schild', ruestung: 3, bewegung: -1 },
  { id: 'magieschild', name: 'Magieschild', typ: 'ruestung', slot: 'schild', ruestung: 1, resistenzen: ['magie'] },
  // Rüstung
  { id: 'lederkappe', name: 'Lederkappe', typ: 'ruestung', slot: 'kopf', ruestung: 1 },
  { id: 'eisenhelm', name: 'Eisenhelm', typ: 'ruestung', slot: 'kopf', ruestung: 2 },
  { id: 'hollerkranz', name: 'Hollerkranz', typ: 'ruestung', slot: 'kopf', ruestung: 1, resistenzen: ['pflanzen'], boni: { glauben: 1, intelligenz: 1 }, hinweis: 'blüht das ganze Jahr' },
  { id: 'lederwams', name: 'Lederwams', typ: 'ruestung', slot: 'brust', ruestung: 1 },
  { id: 'kettenhemd', name: 'Kettenhemd', typ: 'ruestung', slot: 'brust', ruestung: 2, resistenzen: ['schnitt'] },
  { id: 'plattenruestung', name: 'Plattenrüstung', typ: 'ruestung', slot: 'brust', ruestung: 3, bewegung: -1 },
  { id: 'robe', name: 'Robe', typ: 'ruestung', slot: 'brust', ruestung: 0, resistenzen: ['magie'] },
  { id: 'pelzmantel', name: 'Pelzmantel', typ: 'ruestung', slot: 'brust', ruestung: 1, resistenzen: ['wasser'], hinweis: 'schützt vor Kälte' },
  { id: 'lederhose', name: 'Lederhose', typ: 'ruestung', slot: 'beine', ruestung: 1 },
  { id: 'beinschienen', name: 'Beinschienen', typ: 'ruestung', slot: 'beine', ruestung: 2 },
  // Sonstiges
  { id: 'heiltrank', name: 'Heiltrank', typ: 'sonstiges', verbrauch: { leben: 8 } },
  { id: 'quellwasser', name: 'Quellwasser', typ: 'sonstiges', verbrauch: { leben: 10 }, hinweis: 'aus der Quelle des Hollerkönigs' },
  { id: 'seil', name: 'Seil', typ: 'sonstiges' },
  { id: 'fackel', name: 'Fackel', typ: 'sonstiges' },
];

/** Welche Waffenarten und Rüstungen eine Klasse tragen darf (KONZEPT 3.2). */
export const KLASSEN_AUSRUESTUNG: Record<KlasseId, { waffen: WaffenArt[]; schwer: boolean; schild: boolean }> = {
  krieger: { waffen: ['einhand', 'zweihand'], schwer: true, schild: true },
  magier: { waffen: ['magie', 'einhand'], schwer: false, schild: false },
  bogenschuetze: { waffen: ['fern', 'einhand'], schwer: false, schild: false },
  heiler: { waffen: ['magie', 'zweihand', 'einhand'], schwer: false, schild: true },
  schurke: { waffen: ['einhand', 'fern'], schwer: false, schild: false },
  barde: { waffen: ['einhand', 'instrument'], schwer: false, schild: false },
  beschwoerer: { waffen: ['magie', 'einhand'], schwer: false, schild: false },
};

/** Grundausstattung je Klasse: liegt immer im Inventar, die ersten passenden Teile sind angelegt. */
export const STARTAUSRUESTUNG: Record<KlasseId, string[]> = {
  krieger: ['schwert', 'holzschild', 'lederwams'],
  magier: ['stab', 'robe'],
  bogenschuetze: ['bogen', 'dolch', 'lederwams'],
  heiler: ['heilstab', 'lederwams', 'heiltrank'],
  schurke: ['dolch', 'lederwams'],
  barde: ['dolch', 'laute', 'lederwams'],
  beschwoerer: ['buch', 'robe'],
};

/** Schwere Teile (nur Klassen mit `schwer`): Rüstung ab 3 oder mit Bewegungsabzug. */
export function istSchwer(i: Item): boolean {
  return i.typ === 'ruestung' && (i.ruestung >= 3 || (i.bewegung ?? 0) < 0) && i.slot !== 'schild';
}

export function itemNachId(id: string | undefined): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}

/** Findet ein Item über ID oder Namen (Belohnungen werden als Name vergeben). */
export function itemSuchen(text: string | undefined): Item | undefined {
  if (!text) return undefined;
  const t = text.trim().toLowerCase();
  return ITEMS.find((i) => i.id === t || i.name.toLowerCase() === t);
}

export function slotVon(i: Item): Slot | undefined {
  return i.typ === 'waffe' ? 'waffe' : i.typ === 'ruestung' ? i.slot : undefined;
}

export function darfTragen(klasse: KlasseId | undefined, i: Item): boolean {
  if (!klasse) return false;
  if (i.eigen) return i.typ !== 'sonstiges';
  const k = KLASSEN_AUSRUESTUNG[klasse];
  if (i.typ === 'waffe') return k.waffen.includes(i.art);
  if (i.typ === 'ruestung') {
    if (i.slot === 'schild') return k.schild;
    return k.schwer || !istSchwer(i);
  }
  return false;
}

export function itemBeschreibung(i: Item): string {
  const extra = [
    ...Object.entries(i.boni ?? {}).map(([s, w]) => `${w! > 0 ? '+' : ''}${w} ${statName(s)}`),
    i.skill ? `Skill: ${skillNachId(i.skill)?.name ?? i.skill}` : '',
  ].filter(Boolean);
  const basis = grundBeschreibung(i);
  return [basis, ...extra].filter(Boolean).join(' · ');
}

function statName(s: string): string {
  return STATS.find((x) => x.id === s)?.name ?? s;
}

function grundBeschreibung(i: Item): string {
  if (i.typ === 'sonstiges' && i.verbrauch) {
    const v = i.verbrauch;
    return [v.leben ? `+${v.leben} Leben` : '', v.stat && v.wert ? `+${v.wert} ${statName(v.stat)} bis nach dem nächsten Kampf` : '', 'einmal benutzbar']
      .filter(Boolean)
      .join(' · ');
  }
  if (i.typ === 'waffe') {
    const teile = [`${i.wuerfel}${i.bonus ? `+${i.bonus}` : ''} ${i.schadensart}`];
    if (i.element) teile.push(i.element);
    teile.push(`Reichweite ${i.reichweite}`);
    if (i.nachladen) teile.push('nachladen');
    return teile.join(' · ');
  }
  if (i.typ === 'ruestung') {
    const teile = [`Rüstung ${i.ruestung}`];
    if (i.resistenzen?.length) teile.push(`resistent: ${i.resistenzen.join(', ')}`);
    if (i.bewegung) teile.push(`Bewegung ${i.bewegung}`);
    return teile.join(' · ');
  }
  return i.hinweis ?? '';
}
