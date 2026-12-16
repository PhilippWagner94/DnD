import { darfTragen, itemNachId, itemSuchen, SLOT_NAME, STARTAUSRUESTUNG, type Item, type Ruestung, type Slot, type Waffe } from '../data/items';
import { skillNachId, type Skill } from '../data/skills';
import { volkNachId } from '../data/voelker';
import type { Charakter, Element } from './typen';

// Inventar und Ausrüstung (KONZEPT Abschnitt 12). Die Grundausstattung der Klasse ist immer im Inventar,
// geschenkte Gegenstände kommen als Belohnung dazu. Angelegt wird nur, was die Klasse tragen darf.

export const SLOTS: Slot[] = ['waffe', 'schild', 'kopf', 'brust', 'beine'];
export { SLOT_NAME };

export interface InventarEintrag {
  /** Schlüssel (Item-ID oder Text) */
  schluessel: string;
  text: string;
  item?: Item;
  herkunft: 'start' | 'inventar' | 'belohnung';
}

/** Alles, was der Charakter besitzt: Grundausstattung, eigenes Inventar, Belohnungen. */
export function inventarEintraege(c: Charakter): InventarEintrag[] {
  const liste: InventarEintrag[] = [];
  const add = (text: string, herkunft: InventarEintrag['herkunft']) => {
    const item = itemNachId(text) ?? itemSuchen(text);
    liste.push({ schluessel: item?.id ?? text, text: item?.name ?? text, item, herkunft });
  };
  for (const id of c.klasse ? STARTAUSRUESTUNG[c.klasse] : []) add(id, 'start');
  for (const t of c.inventar ?? []) add(t, 'inventar');
  for (const b of c.belohnungen ?? []) if (b.art === 'gegenstand' && b.gegenstand) add(b.gegenstand, 'belohnung');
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

export function gelernteSkills(c: Pick<Charakter, 'skills' | 'klasse'>): Skill[] {
  return (c.skills ?? []).map(skillNachId).filter((s): s is Skill => !!s && s.klasse === c.klasse);
}

/** Rüstungswert: Ausrüstung + Zwerg (+1) + passive Skills. */
export function ruestungsWert(c: Charakter): number {
  const items = Object.values(angelegt(c)).filter((i): i is Ruestung => i?.typ === 'ruestung');
  const zwerg = c.volk === 'zwerg' ? 1 : 0;
  const skills = gelernteSkills(c).reduce((n, s) => n + (s.wirkung.typ === 'passiv' ? (s.wirkung.ruestung ?? 0) : 0), 0);
  return items.reduce((n, i) => n + i.ruestung, 0) + zwerg + skills;
}

/** Bewegungsänderung durch schwere Teile und Skills. */
export function bewegungsMod(c: Charakter): number {
  const items = Object.values(angelegt(c)).filter((i): i is Ruestung => i?.typ === 'ruestung');
  const skills = gelernteSkills(c).reduce((n, s) => n + (s.wirkung.typ === 'passiv' ? (s.wirkung.bewegung ?? 0) : 0), 0);
  return items.reduce((n, i) => n + (i.bewegung ?? 0), 0) + skills;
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
  return Math.max(0, stufe - 1 - gelernteSkills(c).length);
}
