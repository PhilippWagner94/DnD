import type { Belohnung, Charakter } from './typen';

// Neustart bei Level 1 (Wunsch Philipp 22.12.): Nach dem Tutorial zählt nichts mehr, was davor war.
// Die Spielleitung hängt an jeden Charakter einen Eintrag „neustart“. Belohnungen werden beim Abgleich immer vereinigt und
// deshalb nie gelöscht; stattdessen zählen nur Einträge nach dem letzten Neustart. Den Rest räumt das Handy des Besitzers auf.

function letzterNeustart(c: Pick<Charakter, 'belohnungen'>): Belohnung | undefined {
  return (c.belohnungen ?? []).filter((b) => b.art === 'neustart').reduce<Belohnung | undefined>((a, b) => (!a || b.zeit > a.zeit ? b : a), undefined);
}

/** Belohnungen, die noch zählen (auf Wunsch samt dem Neustart-Eintrag selbst). */
export function geltendeBelohnungen(c: Pick<Charakter, 'belohnungen'>, mitNeustart = false): Belohnung[] {
  const n = letzterNeustart(c);
  const alle = c.belohnungen ?? [];
  return n ? alle.filter((b) => b.zeit > n.zeit || (mitNeustart && b.id === n.id)) : alle;
}

/**
 * Besitzer-Handy: Level, EP, Skills, Gegenstände, Boni und Effekte zurücksetzen, volles Leben. Volk, Klasse, Name und die
 * Punkteverteilung bleiben (auf Level 1 gekürzt über nachAbstiegKorrigieren), Nachrichten auch.
 */
export function neustartAusfuehren(c: Charakter): Charakter {
  const n = letzterNeustart(c);
  if (!n || c.neustart === n.id) return c;
  return {
    ...c,
    neustart: n.id,
    level: 1,
    ep: 0,
    boni: undefined,
    leben: undefined,
    skills: [],
    inventar: undefined,
    ausruestung: undefined,
    abgegeben: [],
    hilfen: [],
    geheiltIn: undefined,
    effekte: (c.effekte ?? []).map((e) => (e.zeit <= n.zeit ? { ...e, abgelaufen: true as const } : e)),
  };
}
