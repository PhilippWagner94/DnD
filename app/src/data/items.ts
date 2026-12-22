import type { Element, KlasseId, StatId, WuerfelArt } from '../lib/typen';
import { STATS } from './balance';
import { skillNachId } from './skills';

// Gegenstände, Waffen, Rüstung (KONZEPT Abschnitt 12, Excel-Blatt „Waffen“). Alle Zahlen sind Vorschläge und hier änderbar.
// Schaden = Würfel + Bonus + Stat/3 − Rüstung des Ziels (mind. 1). Schadensarten: Stich, Schnitt (doppelt gegen Rüstung 0),
// Schlag (ignoriert Rüstung), Magie; dazu optional ein Element (z. B. Frostdolch: Wasser).

export type WaffenArt = 'einhand' | 'zweihand' | 'fern' | 'magie' | 'instrument';
export type Slot = 'waffe' | 'schild' | 'kopf' | 'brust' | 'beine' | 'schmuck';

export const SLOT_NAME: Record<Slot, string> = { waffe: 'Waffe', schild: 'Schild', kopf: 'Kopf', brust: 'Brust', beine: 'Beine', schmuck: 'Schmuck' };

interface ItemBasis {
  id: string;
  name: string;
  hinweis?: string;
  /** besonderer Fund; ohne Angabe gewöhnlich */
  seltenheit?: 'selten' | 'legendaer';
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
  { id: 'wurfaxt', name: 'Wurfaxt', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 0, schadensart: 'schnitt', stat: 'staerke', reichweite: 3, hinweis: 'kommt von selbst zurück. Meistens.' },
  { id: 'rapier', name: 'Rapier', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 1, schadensart: 'stich', stat: 'geschick', reichweite: 1 },
  { id: 'flammenschwert', name: 'Flammenschwert', seltenheit: 'selten', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 1, schadensart: 'schnitt', element: 'feuer', stat: 'staerke', reichweite: 1, hinweis: 'beleuchtet auch das Lager' },
  { id: 'schattenklinge', name: 'Schattenklinge', seltenheit: 'selten', typ: 'waffe', art: 'einhand', wuerfel: 'W6', bonus: 1, schadensart: 'stich', element: 'dunkelheit', stat: 'geschick', reichweite: 1, boni: { initiative: 1 }, hinweis: 'wirft keinen Schatten, sie ist einer' },
  { id: 'sonnenklinge', name: 'Sonnenklinge', seltenheit: 'legendaer', typ: 'waffe', art: 'einhand', wuerfel: 'W8', bonus: 2, schadensart: 'schnitt', element: 'licht', stat: 'staerke', reichweite: 1, boni: { charisma: 1 }, skill: 'wirbelklinge', hinweis: 'geht bei Sonnenaufgang von selbst an' },
  // Zweihand
  { id: 'kampfstab', name: 'Kampfstab', typ: 'waffe', art: 'zweihand', wuerfel: 'W6', bonus: 0, schadensart: 'schlag', stat: 'staerke', reichweite: 1 },
  { id: 'speer', name: 'Speer', typ: 'waffe', art: 'zweihand', wuerfel: 'W6', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 2 },
  { id: 'kriegshammer', name: 'Kriegshammer', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 0, schadensart: 'schlag', stat: 'staerke', reichweite: 1 },
  { id: 'zweihaender', name: 'Zweihänder', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 1, schadensart: 'schnitt', stat: 'staerke', reichweite: 1 },
  { id: 'hellebarde', name: 'Hellebarde', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 0, schadensart: 'schnitt', stat: 'staerke', reichweite: 2 },
  { id: 'donnerhammer', name: 'Donnerhammer', seltenheit: 'legendaer', typ: 'waffe', art: 'zweihand', wuerfel: 'W8', bonus: 3, schadensart: 'schlag', element: 'licht', stat: 'staerke', reichweite: 1, skill: 'wuchtschlag', hinweis: 'grollt, wenn Regen kommt' },
  // Fernkampf
  { id: 'bogen', name: 'Bogen', typ: 'waffe', art: 'fern', wuerfel: 'W6', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 6 },
  { id: 'geweihbogen', name: 'Geweihbogen', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 0, schadensart: 'stich', element: 'pflanzen', stat: 'geschick', reichweite: 6, hinweis: 'aus dem Geweih des Hollerkönigs' },
  { id: 'armbrust', name: 'Armbrust', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 0, schadensart: 'stich', stat: 'geschick', reichweite: 6, nachladen: true },
  { id: 'schleuder', name: 'Steinschleuder', typ: 'waffe', art: 'fern', wuerfel: 'W4', bonus: 0, schadensart: 'schlag', stat: 'geschick', reichweite: 4 },
  { id: 'pistole', name: 'Repetierpistole', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 1, schadensart: 'stich', stat: 'geschick', reichweite: 4, nachladen: true },
  { id: 'langbogen', name: 'Langbogen', typ: 'waffe', art: 'fern', wuerfel: 'W6', bonus: 1, schadensart: 'stich', stat: 'geschick', reichweite: 8 },
  { id: 'giftblasrohr', name: 'Blasrohr', typ: 'waffe', art: 'fern', wuerfel: 'W4', bonus: 1, schadensart: 'stich', element: 'gift', stat: 'geschick', reichweite: 5 },
  { id: 'sturmbogen', name: 'Sturmbogen', seltenheit: 'legendaer', typ: 'waffe', art: 'fern', wuerfel: 'W8', bonus: 2, schadensart: 'stich', element: 'licht', stat: 'geschick', reichweite: 7, skill: 'pfeilhagel', hinweis: 'die Sehne knistert' },
  // Magie
  { id: 'stab', name: 'Magierstab', typ: 'waffe', art: 'magie', wuerfel: 'W6', bonus: 0, schadensart: 'magie', stat: 'intelligenz', reichweite: 5 },
  { id: 'buch', name: 'Zauberbuch', typ: 'waffe', art: 'magie', wuerfel: 'W4', bonus: 1, schadensart: 'magie', stat: 'intelligenz', reichweite: 4 },
  { id: 'heilstab', name: 'Heilerstab', typ: 'waffe', art: 'magie', wuerfel: 'W4', bonus: 0, schadensart: 'licht', stat: 'glauben', reichweite: 3 },
  { id: 'laute', name: 'Laute', typ: 'waffe', art: 'instrument', wuerfel: 'W4', bonus: 0, schadensart: 'magie', stat: 'charisma', reichweite: 3, hinweis: 'Misstöne schmerzen' },
  { id: 'eisstab', name: 'Eisstab', seltenheit: 'selten', typ: 'waffe', art: 'magie', wuerfel: 'W6', bonus: 1, schadensart: 'magie', element: 'wasser', stat: 'intelligenz', reichweite: 5, hinweis: 'hält Getränke kühl' },
  { id: 'rankenbuch', name: 'Buch der Ranken', seltenheit: 'selten', typ: 'waffe', art: 'magie', wuerfel: 'W6', bonus: 0, schadensart: 'magie', element: 'pflanzen', stat: 'intelligenz', reichweite: 4, skill: 'rankenfalle', hinweis: 'will regelmäßig gegossen werden' },
  { id: 'sonnenstab', name: 'Sonnenstab', seltenheit: 'selten', typ: 'waffe', art: 'magie', wuerfel: 'W6', bonus: 0, schadensart: 'licht', stat: 'glauben', reichweite: 4, boni: { glauben: 1 } },
  { id: 'sternenstab', name: 'Sternenstab', seltenheit: 'legendaer', typ: 'waffe', art: 'magie', wuerfel: 'W8', bonus: 2, schadensart: 'magie', stat: 'intelligenz', reichweite: 6, boni: { intelligenz: 1 }, skill: 'meteor', hinweis: 'in klaren Nächten summt er' },
  { id: 'silberfloete', name: 'Silberflöte', seltenheit: 'selten', typ: 'waffe', art: 'instrument', wuerfel: 'W6', bonus: 1, schadensart: 'magie', stat: 'charisma', reichweite: 4, boni: { charisma: 1 }, hinweis: 'Ratten hören aufmerksam zu' },
  // Schilde
  { id: 'holzschild', name: 'Holzschild', typ: 'ruestung', slot: 'schild', ruestung: 1 },
  { id: 'stahlschild', name: 'Stahlschild', typ: 'ruestung', slot: 'schild', ruestung: 2, bewegung: -1 },
  { id: 'turmschild', name: 'Turmschild', typ: 'ruestung', slot: 'schild', ruestung: 3, bewegung: -1 },
  { id: 'magieschild', name: 'Magieschild', typ: 'ruestung', slot: 'schild', ruestung: 1, resistenzen: ['magie'] },
  { id: 'drachenschild', name: 'Drachenschild', seltenheit: 'selten', typ: 'ruestung', slot: 'schild', ruestung: 2, resistenzen: ['feuer'], hinweis: 'eine einzige, sehr große Schuppe' },
  { id: 'spiegelschild', name: 'Spiegelschild', seltenheit: 'legendaer', typ: 'ruestung', slot: 'schild', ruestung: 2, resistenzen: ['magie', 'licht'], boni: { wahrnehmung: 1 }, hinweis: 'man sieht immer gut aus' },
  // Rüstung
  { id: 'lederkappe', name: 'Lederkappe', typ: 'ruestung', slot: 'kopf', ruestung: 1 },
  { id: 'eisenhelm', name: 'Eisenhelm', typ: 'ruestung', slot: 'kopf', ruestung: 2 },
  { id: 'hollerkranz', name: 'Hollerkranz', typ: 'ruestung', slot: 'kopf', ruestung: 1, resistenzen: ['pflanzen'], boni: { glauben: 1, intelligenz: 1 }, hinweis: 'blüht das ganze Jahr' },
  { id: 'magierhut', name: 'Magierhut', typ: 'ruestung', slot: 'kopf', ruestung: 0, boni: { intelligenz: 1 }, hinweis: 'spitz, muss so' },
  { id: 'wolfshaube', name: 'Wolfshaube', seltenheit: 'selten', typ: 'ruestung', slot: 'kopf', ruestung: 1, boni: { wahrnehmung: 2 } },
  { id: 'heldenkrone', name: 'Krone des letzten Königs', seltenheit: 'legendaer', typ: 'ruestung', slot: 'kopf', ruestung: 1, boni: { charisma: 2, glauben: 1 }, skill: 'kampfruf', hinweis: 'passt jedem, gehört niemandem' },
  { id: 'lederwams', name: 'Lederwams', typ: 'ruestung', slot: 'brust', ruestung: 1 },
  { id: 'kettenhemd', name: 'Kettenhemd', typ: 'ruestung', slot: 'brust', ruestung: 2, resistenzen: ['schnitt'] },
  { id: 'plattenruestung', name: 'Plattenrüstung', typ: 'ruestung', slot: 'brust', ruestung: 3, bewegung: -1 },
  { id: 'robe', name: 'Robe', typ: 'ruestung', slot: 'brust', ruestung: 0, resistenzen: ['magie'] },
  { id: 'pelzmantel', name: 'Pelzmantel', typ: 'ruestung', slot: 'brust', ruestung: 1, resistenzen: ['wasser'], hinweis: 'schützt vor Kälte' },
  { id: 'schattenmantel', name: 'Schattenmantel', seltenheit: 'selten', typ: 'ruestung', slot: 'brust', ruestung: 1, resistenzen: ['dunkelheit'], boni: { geschick: 1 }, hinweis: 'schluckt jedes Geräusch' },
  { id: 'runenrobe', name: 'Runenrobe', seltenheit: 'selten', typ: 'ruestung', slot: 'brust', ruestung: 1, resistenzen: ['magie'], boni: { intelligenz: 1, glauben: 1 } },
  { id: 'schuppenpanzer', name: 'Drachenschuppenpanzer', seltenheit: 'legendaer', typ: 'ruestung', slot: 'brust', ruestung: 4, resistenzen: ['feuer', 'schnitt'], bewegung: -1 },
  { id: 'lederhose', name: 'Lederhose', typ: 'ruestung', slot: 'beine', ruestung: 1 },
  { id: 'beinschienen', name: 'Beinschienen', typ: 'ruestung', slot: 'beine', ruestung: 2 },
  { id: 'kletterstiefel', name: 'Kletterstiefel', typ: 'ruestung', slot: 'beine', ruestung: 0, boni: { geschick: 1 } },
  { id: 'siebenmeilenstiefel', name: 'Siebenmeilenstiefel', seltenheit: 'legendaer', typ: 'ruestung', slot: 'beine', ruestung: 1, bewegung: 3, hinweis: 'vorher üben' },
  // Schmuck (jede Klasse, ein Platz)
  { id: 'baerenring', name: 'Bärenring', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { staerke: 1 } },
  { id: 'falkenamulett', name: 'Falkenamulett', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { wahrnehmung: 1, initiative: 1 } },
  { id: 'gluecksmuenze', name: 'Glücksmünze', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { charisma: 1, geschick: 1 }, hinweis: 'zeigt immer Kopf' },
  { id: 'herzstein', name: 'Herzstein', seltenheit: 'selten', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { ausdauer: 2 }, hinweis: 'schlägt im Takt mit' },
  { id: 'schutzamulett', name: 'Schutzamulett', seltenheit: 'selten', typ: 'ruestung', slot: 'schmuck', ruestung: 1, resistenzen: ['gift'] },
  { id: 'funkenring', name: 'Funkenring', seltenheit: 'selten', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { intelligenz: 1 }, skill: 'funkenschlag', hinweis: 'nicht in der Nähe von Heu tragen' },
  { id: 'heilring', name: 'Ring der Quelle', seltenheit: 'selten', typ: 'ruestung', slot: 'schmuck', ruestung: 0, boni: { glauben: 1 }, skill: 'grosse_heilung' },
  { id: 'phoenixfeder', name: 'Phönixfeder', seltenheit: 'legendaer', typ: 'ruestung', slot: 'schmuck', ruestung: 0, resistenzen: ['feuer'], boni: { ausdauer: 1, glauben: 1 }, skill: 'wunder', hinweis: 'immer warm' },
  // Verbrauch
  { id: 'grosser_heiltrank', name: 'Großer Heiltrank', typ: 'sonstiges', verbrauch: { leben: 16 } },
  { id: 'baerentrank', name: 'Bärentrank', typ: 'sonstiges', verbrauch: { stat: 'staerke', wert: 2 }, hinweis: 'schmeckt nach Honig und Wald' },
  { id: 'katzentrank', name: 'Katzentrank', typ: 'sonstiges', verbrauch: { stat: 'geschick', wert: 2 } },
  { id: 'eulentrank', name: 'Eulentrank', typ: 'sonstiges', verbrauch: { stat: 'intelligenz', wert: 2 } },
  { id: 'weihwasser', name: 'Weihwasser', typ: 'sonstiges', verbrauch: { stat: 'glauben', wert: 2, leben: 3 } },
  { id: 'zungenloeser', name: 'Zungenlöser', typ: 'sonstiges', verbrauch: { stat: 'charisma', wert: 2 }, hinweis: 'Danach redet man viel. Sehr viel.' },
  { id: 'reiseproviant', name: 'Reiseproviant', typ: 'sonstiges', verbrauch: { leben: 4 } },
  // Sonstiges
  { id: 'heiltrank', name: 'Heiltrank', typ: 'sonstiges', verbrauch: { leben: 8 } },
  { id: 'quellwasser', name: 'Quellwasser', typ: 'sonstiges', verbrauch: { leben: 10 }, hinweis: 'aus der Quelle des Hollerkönigs' },
  { id: 'seil', name: 'Seil', typ: 'sonstiges' },
  { id: 'fackel', name: 'Fackel', typ: 'sonstiges' },
  { id: 'dietrich', name: 'Dietrich', typ: 'sonstiges', hinweis: 'Vorteil beim Schlösserknacken' },
  { id: 'wurfhaken', name: 'Wurfhaken', typ: 'sonstiges', hinweis: 'Vorteil beim Klettern mit Seil' },
  { id: 'fernrohr', name: 'Fernrohr', typ: 'sonstiges', hinweis: 'Vorteil beim Spähen auf Entfernung' },
  { id: 'verkleidung', name: 'Verkleidung', typ: 'sonstiges', hinweis: 'Vorteil beim Täuschen, solange niemand genau hinsieht' },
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
  barde: ['laute', 'dolch', 'lederwams'],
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

/** Gruppen für die Auswahl beim Belohnen. */
export type ItemGruppe = 'waffen' | 'ruestung' | 'schmuck' | 'traenke' | 'nuetzliches';
export const ITEM_GRUPPEN: Record<ItemGruppe, string> = { waffen: '⚔️ Waffen', ruestung: '🛡️ Rüstung', schmuck: '💍 Schmuck', traenke: '🧪 Tränke', nuetzliches: '🎒 Nützliches' };

export function itemGruppe(i: Item): ItemGruppe {
  if (i.typ === 'waffe') return 'waffen';
  if (i.typ === 'ruestung') return i.slot === 'schmuck' ? 'schmuck' : 'ruestung';
  return i.verbrauch ? 'traenke' : 'nuetzliches';
}

export const SELTENHEIT: Record<NonNullable<Item['seltenheit']>, { name: string; symbol: string }> = { selten: { name: 'selten', symbol: '🔹' }, legendaer: { name: 'legendär', symbol: '🔶' } };

export function slotVon(i: Item): Slot | undefined {
  return i.typ === 'waffe' ? 'waffe' : i.typ === 'ruestung' ? i.slot : undefined;
}

export function darfTragen(klasse: KlasseId | undefined, i: Item): boolean {
  if (!klasse) return false;
  if (i.eigen) return i.typ !== 'sonstiges';
  const k = KLASSEN_AUSRUESTUNG[klasse];
  if (i.typ === 'waffe') return k.waffen.includes(i.art);
  if (i.typ === 'ruestung') {
    if (i.slot === 'schmuck') return true;
    if (i.slot === 'schild') return k.schild;
    return k.schwer || !istSchwer(i);
  }
  return false;
}

export function itemBeschreibung(i: Item): string {
  const extra = [
    i.seltenheit ? `${SELTENHEIT[i.seltenheit].symbol} ${SELTENHEIT[i.seltenheit].name}` : '',
    ...Object.entries(i.boni ?? {}).map(([s, w]) => `${w! > 0 ? '+' : ''}${w} ${statName(s)}`),
    i.skill ? `Skill: ${skillNachId(i.skill)?.name ?? i.skill}` : '',
  ].filter(Boolean);
  const basis = grundBeschreibung(i);
  const hinweis = i.typ === 'sonstiges' && !i.verbrauch ? '' : i.hinweis;
  return [basis, ...extra, hinweis ? `„${hinweis}“` : ''].filter(Boolean).join(' · ');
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
    const teile = i.ruestung || i.slot !== 'schmuck' ? [`Rüstung ${i.ruestung}`] : [];
    if (i.resistenzen?.length) teile.push(`resistent: ${i.resistenzen.join(', ')}`);
    if (i.bewegung) teile.push(`Bewegung ${i.bewegung > 0 ? '+' : ''}${i.bewegung}`);
    return teile.join(' · ');
  }
  return i.hinweis ?? '';
}
