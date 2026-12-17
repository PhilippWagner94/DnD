import { describe, expect, it } from 'vitest';
import { belohnungAnwenden, belohnungErstellen } from './belohnung';
import { geschenkeUebernehmen } from './inventar';
import { epBisLevel, hatGeholfen, heilen, helfen, hilfeNutzen, offeneHilfen, istGeloescht, lebenAnrechnen, levelAbzug, nachAbstiegKorrigieren, nachrichtenAn, nachrichtSenden, TeamFehler, unterhaltung } from './team';
import type { Charakter } from './typen';
import { abgeleitet, gesamtWerte, punkteGesamt, punkteVerteilt, stufe } from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Grok', istTest: false, level: 1, ep: 0, missionen: [], volk: 'zwerg', geschlecht: 'm', klasse: 'krieger', ...teil };
}

describe('Team: Nachrichten', () => {
  it('stehen beim Absender und ergeben eine Unterhaltung', () => {
    const a = nachrichtSenden(held(), 'c2', ' Hallo ', 'n1', new Date('2026-12-17T08:00:00Z'));
    const b = nachrichtSenden(held({ id: 'c2', name: 'Lyra' }), 'c1', 'Hi!', 'n2', new Date('2026-12-17T08:01:00Z'));
    expect(unterhaltung(a, b).map((z) => [z.text, z.ich])).toEqual([
      ['Hallo', true],
      ['Hi!', false],
    ]);
    expect(nachrichtenAn('c1', [a, b]).map((n) => n.vonName)).toEqual(['Lyra']);
    expect(() => nachrichtSenden(held(), 'c2', '  ', 'n3')).toThrow(TeamFehler);
  });
});

describe('Team: Heilen außerhalb des Kampfes', () => {
  it('Heiler heilt einen verletzten Mitspieler einmal pro Szene, das Ziel übernimmt es', () => {
    const heiler = held({ id: 'h', name: 'Mira', klasse: 'heiler' });
    const krieger = held({ id: 'k', leben: 2 });
    const r = heilen(heiler, krieger, 4, 'm:s1', 'g1');
    expect(r.menge).toBeGreaterThanOrEqual(4);
    expect(() => heilen(r.c, krieger, 4, 'm:s1', 'g2')).toThrow('schon geheilt');
    const neu = lebenAnrechnen(geschenkeUebernehmen(krieger, [r.c, krieger]));
    expect(neu.leben).toBe(2 + r.menge);
    expect(lebenAnrechnen(neu)).toBe(neu); // nicht doppelt
    expect(() => heilen(held({ klasse: 'krieger' }), krieger, 4, 'x', 'g')).toThrow(TeamFehler);
  });

  it('Leben-Strafe der Spielleitung senkt das Leben, nie unter 0', () => {
    const c = held();
    const b = belohnungErstellen({ art: 'leben', wert: -999 }, 'b1', 'sl');
    expect(lebenAnrechnen(belohnungAnwenden(c, b)).leben).toBe(0);
    expect(abgeleitet(c, gesamtWerte(c)).leben).toBeGreaterThan(0);
  });
});

describe('Team: Strafen und Löschen', () => {
  it('Level abziehen und zurücksetzen über EP', () => {
    const c = held({ ep: epBisLevel(3) + 20 });
    expect(stufe(c)).toBe(3);
    const eins = levelAbzug(c, 1)!;
    const c2 = belohnungAnwenden(c, belohnungErstellen(eins, 'b1', 'sl'));
    expect(stufe(c2)).toBe(2);
    const reset = belohnungAnwenden(c2, belohnungErstellen(levelAbzug(c2, 99)!, 'b2', 'sl'));
    expect(stufe(reset)).toBe(1);
    expect(levelAbzug(reset, 1)).toBeNull();
  });

  it('nach dem Abstieg werden Skills und Skillpunkte gekappt', () => {
    const c = held({ ep: 0, skills: ['wuchtschlag', 'standhaft'], punkte: { staerke: 8, ausdauer: 8 } });
    const k = nachAbstiegKorrigieren(c);
    expect(k.skills).toEqual([]);
    expect(punkteVerteilt(k)).toBe(punkteGesamt(1));
    expect(nachAbstiegKorrigieren(k)).toBe(k);
  });

  it('Löschung der Spielleitung zählt sofort als gelöscht', () => {
    const c = belohnungAnwenden(held(), belohnungErstellen({ art: 'loeschung' }, 'b1', 'sl'));
    expect(istGeloescht(c)).toBe(true);
    expect(istGeloescht(held())).toBe(false);
  });
});

describe('Team: Helfen', () => {
  it('gibt einmal pro Szene Vorteil auf die nächste Probe des anderen', () => {
    const a = held({ id: 'a', name: 'Mira' });
    const b = held({ id: 'b', name: 'Bodo' });
    const a2 = helfen(a, b, 'm:s1', 'h1');
    expect(hatGeholfen(a2, 'm:s1')).toBe(true);
    expect(() => helfen(a2, b, 'm:s1', 'h2')).toThrow(TeamFehler);
    expect(() => helfen(a, a, 'm:s1', 'h3')).toThrow(TeamFehler);
    expect(offeneHilfen(b, [a2, b]).map((h) => h.vonName)).toEqual(['Mira']);
    const b2 = hilfeNutzen(b, 'h1');
    expect(offeneHilfen(b2, [a2, b2])).toEqual([]);
  });
});
