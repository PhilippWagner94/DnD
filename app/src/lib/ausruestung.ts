import { darfTragen, itemNachId, itemSuchen, SLOT_NAME, STARTAUSRUESTUNG, type Item, type Ruestung, type Slot, type Waffe } from '../data/items';
import { geltendeBelohnungen } from './neustart';
import { skillNachId, startSkill, type Skill } from '../data/skills';
import { volkNachId } from '../data/voelker';
import type { Charakter, Element, StatId } from './typen';

// Inventar und Ausrüstung (KONZEPT Abschnitt 12). Die Grundausstattung der Klasse ist immer im Inventar,
// geschenkte Gegenstände kommen als Belohnung dazu. Angelegt wird nur, was die Klasse tragen darf.

export const SLOTS: Slot[] = ['waffe', 'schild', 'kopf', 'brust', 'beine', 'schmuck'];
export { SLOT_NAME };

export interface InventarEintrag {
  /** Schlüssel (Item-ID oder Text) */
  schluessel: string;
  /** eindeutig je Stück (zum Verschenken und Benutzen): start:<id>:<n>, inv:<n>, bel:<Belohnungs-ID> */
  instanz: string;
  text: string;
  item?: Item;
  herkunft: 'start' | 'inventar' | 'belohnung';
}

/** Alles, was der Charakter besitzt: Grundausstattung, eigenes Inventar, Belohnungen. */
export function inventarEintraege(c: Charakter): InventarEintrag[] {
  const liste: InventarEintrag[] = [];
  const weg = new Set(c.abgegeben ?? []);
  const add = (text: string, herkunft: InventarEintrag['herkunft'], instanz: string, eigenes?: Item) => {
    if (weg.has(instanz)) return;
    const item = eigenes ?? itemNachId(text) ?? itemSuchen(text);
    liste.push({ schluessel: item?.id ?? text, instanz, text: item?.name ?? text, item, herkunft });
  };
  (c.klasse ? STARTAUSRUESTUNG[c.klasse] : []).forEach((id, n) => add(id, 'start', `start:${id}:${n}`));
  (c.inventar ?? []).forEach((t, n) => add(t, 'inventar', `inv:${n}`));
  for (const b of geltendeBelohnungen(c)) if (b.art === 'gegenstand' && b.gegenstand) add(b.gegenstand, 'belohnung', `bel:${b.id}`, b.item);
  return liste;
}

/** Gegenstände, die in diesen Platz passen und getragen werden dürfen (ohne Doppelte). */
export function passendFuer(c: Charakter, slot: Slot): Item[] {
  const m = new Map<string, Item>();
  for (const e of inventarEintraege(c)) {
    const i = e.item;
    if (!i || !darfTragen(c.klasse, i)) continue;
    const s: Slot | undefined = i.typ === 'waffe' ? 'waffe' : i.typ === 'ruestung' ? i.slot : undefined;
    if (s === slot) m.set(i.id, i);
  }
  return [...m.values()];
}

/** Angelegte Ausrüstung: gewählt, sonst das erste passende Teil der Grundausstattung. Ungültiges zählt nicht. */
export function angelegt(c: Charakter): Partial<Record<Slot, Item>> {
  const r: Partial<Record<Slot, Item>> = {};
  for (const slot of SLOTS) {
    const moeglich = passendFuer(c, slot);
    const wahl = c.ausruestung?.[slot];
    if (wahl === '') continue;
    const item = wahl !== undefined ? moeglich.find((i) => i.id === wahl) : undefined;
    if (item) r[slot] = item;
    else {
      // nichts gewählt oder nicht (mehr) tragbar: Grundausstattung
      const start = c.klasse ? STARTAUSRUESTUNG[c.klasse] : [];
      const def = moeglich.find((i) => start.includes(i.id));
      if (def) r[slot] = def;
    }
  }
  // Zweihandwaffe: kein Schild
  if ((r.waffe as Waffe | undefined)?.art === 'zweihand') delete r.schild;
  return r;
}

export function anlegen(c: Charakter, slot: Slot, itemId: string): Charakter {
  return { ...c, ausruestung: { ...(c.ausruestung ?? {}), [slot]: itemId } };
}

export function waffe(c: Charakter): Waffe | undefined {
  return angelegt(c).waffe as Waffe | undefined;
}

/** Stat-Boni der angelegten Gegenstände. */
export function ausruestungBoni(c: Charakter): Partial<Record<StatId, number>> {
  const r: Partial<Record<StatId, number>> = {};
  for (const i of Object.values(angelegt(c))) for (const [s, w] of Object.entries(i?.boni ?? {})) r[s as StatId] = (r[s as StatId] ?? 0) + (w ?? 0);
  return r;
}

/** Skills, die angelegte Gegenstände verleihen (auch klassenfremde). */
export function itemSkills(c: Charakter): Skill[] {
  return Object.values(angelegt(c))
    .map((i) => skillNachId(i?.skill))
    .filter((s): s is Skill => !!s);
}

/** Beim Aufstieg gewählte Skills (ohne den Start-Skill). */
export function gewaehlteSkills(c: Pick<Charakter, 'skills' | 'klasse'>): Skill[] {
  return (c.skills ?? []).map(skillNachId).filter((s): s is Skill => !!s && s.klasse === c.klasse && !s.start);
}

/** Alle Skills der Figur: Start-Skill der Klasse und gewählte. */
export function gelernteSkills(c: Pick<Charakter, 'skills' | 'klasse'>): Skill[] {
  const start = startSkill(c.klasse);
  return [...(start ? [start] : []), ...gewaehlteSkills(c)];
}

/** Summe eines passiven Skill-Bonus. */
export function passivSumme(c: Pick<Charakter, 'skills' | 'klasse'>, feld: 'ruestung' | 'bewegung' | 'leben' | 'mana' | 'verteidigung' | 'treffer' | 'schaden' | 'reichweite'): number {
  return gelernteSkills(c).reduce((n, s) => n + (s.wirkung.typ === 'passiv' ? (s.wirkung[feld] ?? 0) : 0), 0);
}

/** Rüstungswert: Ausrüstung + Zwerg (+1) + passive Skills. */
export function ruestungsWert(c: Charakter): number {
  const items = Object.values(angelegt(c)).filter((i): i is Ruestung => i?.typ === 'ruestung');
  const zwerg = c.volk === 'zwerg' ? 1 : 0;
  return items.reduce((n, i) => n + i.ruestung, 0) + zwerg + passivSumme(c, 'ruestung');
}

/** Bewegungsänderung durch schwere Teile und Skills. */
export function bewegungsMod(c: Charakter): number {
  const items = Object.values(angelegt(c)).filter((i): i is Ruestung => i?.typ === 'ruestung');
  return items.reduce((n, i) => n + (i.bewegung ?? 0), 0) + passivSumme(c, 'bewegung');
}

export function resistenzen(c: Charakter): Element[] {
  const v = volkNachId(c.volk);
  const items = Object.values(angelegt(c)).flatMap((i) => (i?.typ === 'ruestung' ? (i.resistenzen ?? []) : []));
  return [...new Set([...(v?.resistenzen ?? []), ...items])];
}

export function schwaechen(c: Charakter): Element[] {
  return volkNachId(c.volk)?.schwaechen ?? [];
}

/** Skills, die beim nächsten Levelaufstieg … bzw. jetzt wählbar sind. */
export function skillsOffen(c: Pick<Charakter, 'skills' | 'klasse'>, stufe: number): number {
  return Math.max(0, stufe - 1 - gewaehlteSkills(c).length);
}
