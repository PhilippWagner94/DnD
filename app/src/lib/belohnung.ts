import type { Item } from '../data/items';
import { STATS } from '../data/balance';
import { geltendeBelohnungen } from './neustart';
import type { Belohnung, Charakter, EffektDauer, StatId } from './typen';
import { epGutschrift } from './werte';

// Freie Belohnungen der Spielleitung (docs/KONZEPT.md Abschnitt 25).
// Eine Belohnung wird nur als Eintrag an den Charakter gehängt; EP, Boni, Effekte und Inventar werden daraus berechnet.
// So geht beim Abgleich nichts verloren, auch wenn Spieler und Spielleitung gleichzeitig ändern.

export const DAUER_TEXT: Record<EffektDauer | 'dauerhaft', string> = {
  naechsterKampf: 'bis nach dem nächsten Kampf',
  rast: 'bis zur nächsten Rast',
  mission: 'bis Missionsende',
  dauerhaft: 'dauerhaft',
};

export type BelohnungEingabe =
  | { art: 'ep'; wert: number; grund?: string }
  | { art: 'stat'; stat: StatId; wert: number; dauer: EffektDauer | 'dauerhaft'; grund?: string }
  | { art: 'gegenstand'; gegenstand: string; item?: Item; grund?: string }
  | { art: 'leben'; wert: number; grund?: string }
  | { art: 'neustart'; grund?: string }
  | { art: 'loeschung'; grund?: string };

export class BelohnungFehler extends Error {}

export function belohnungErstellen(e: BelohnungEingabe, id: string, von: string, jetzt = new Date()): Belohnung {
  const basis = { id, zeit: jetzt.toISOString(), von, grund: e.grund?.trim() || undefined };
  if (e.art === 'ep') {
    if (!Number.isFinite(e.wert) || e.wert === 0) throw new BelohnungFehler('Bitte eine EP-Zahl angeben.');
    return { ...basis, art: 'ep', wert: Math.round(e.wert) };
  }
  if (e.art === 'stat') {
    if (!Number.isFinite(e.wert) || e.wert === 0) throw new BelohnungFehler('Bitte einen Wert angeben (z. B. +1).');
    return { ...basis, art: 'stat', stat: e.stat, wert: Math.round(e.wert), dauer: e.dauer };
  }
  if (e.art === 'leben') {
    if (!Number.isFinite(e.wert) || e.wert === 0) throw new BelohnungFehler('Bitte angeben, wie viel Leben.');
    return { ...basis, art: 'leben', wert: Math.round(e.wert) };
  }
  if (e.art === 'loeschung' || e.art === 'neustart') return { ...basis, art: e.art };
  if (!e.gegenstand.trim()) throw new BelohnungFehler('Bitte den Gegenstand benennen.');
  return { ...basis, art: 'gegenstand', gegenstand: e.gegenstand.trim(), ...(e.item ? { item: e.item } : {}) };
}

/** Hängt die Belohnung an (gleiche ID wird nicht doppelt angehängt). */
export function belohnungAnwenden(c: Charakter, b: Belohnung): Charakter {
  if (c.belohnungen?.some((x) => x.id === b.id)) return c;
  return { ...c, belohnungen: [...(c.belohnungen ?? []), b] };
}

/** Kurztext, z. B. „+11 EP“ (mit Volksbonus), „+2 Stärke bis nach dem nächsten Kampf“, „🎁 Seil“. */
export function belohnungText(b: Belohnung, c?: Pick<Charakter, 'volk'>): string {
  if (b.art === 'ep') {
    const ep = epGutschrift(c?.volk, b.wert ?? 0);
    return `${ep >= 0 ? '+' : ''}${ep} EP`;
  }
  if (b.art === 'stat') {
    const name = STATS.find((s) => s.id === b.stat)?.name ?? '';
    return `${(b.wert ?? 0) > 0 ? '+' : ''}${b.wert ?? 0} ${name} ${DAUER_TEXT[b.dauer ?? 'dauerhaft']}`;
  }
  if (b.art === 'leben') return `${(b.wert ?? 0) > 0 ? '+' : ''}${b.wert ?? 0} Leben`;
  if (b.art === 'loeschung') return 'Charakter gelöscht';
  if (b.art === 'neustart') return 'Neues Abenteuer: Level 1';
  return `🎁 ${b.gegenstand ?? 'Gegenstand'}`;
}

/** Neue Belohnungen, die der Spieler noch nicht gesehen hat (für die Einblendung). */
export function neueBelohnungen(c: Charakter | undefined, gesehen: Set<string>): Belohnung[] {
  return (c ? geltendeBelohnungen(c, true) : []).filter((b) => !gesehen.has(b.id) && b.art !== 'loeschung');
}
