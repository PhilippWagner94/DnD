import { describe, expect, it } from 'vitest';
import { BALANCE } from '../data/balance';
import type { Charakter } from './typen';
import {
  abgeleitet,
  basisWerte,
  effekteBeenden,
  epGutschrift,
  erstellungFehlt,
  gesamtWerte,
  grundWerte,
  kannErhoehen,
  manaRechnung,
  kannSenken,
  levelAusEp,
  punktAendern,
  punkteKappen,
  punkteUebrig,
  schnellanlage,
  STAT_IDS,
} from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Gröndal', istTest: false, level: 1, ep: 0, missionen: [], volk: 'zwerg', geschlecht: 'm', klasse: 'krieger', ...teil };
}

describe('Grundwerte', () => {
  it('Zwerg-Krieger: Grundwert + Volk + Klasse', () => {
    const w = basisWerte('zwerg', 'krieger');
    expect(w.staerke).toBe(BALANCE.grundwert + 1 + 2);
    expect(w.ausdauer).toBe(BALANCE.grundwert + 2 + 1);
    expect(w.initiative).toBe(BALANCE.grundwert - 1);
    expect(w.charisma).toBe(BALANCE.grundwert);
  });
  it('Mensch bekommt den freien Bonus nur auf den gewählten Stat', () => {
    expect(basisWerte('mensch', 'barde', 'geschick').geschick).toBe(BALANCE.grundwert + 1);
    expect(basisWerte('mensch', 'barde').geschick).toBe(BALANCE.grundwert);
  });
  it('kein Stat startet über maxStart, egal welche Kombination', () => {
    for (const v of ['mensch', 'elf', 'zwerg', 'wolfsmensch', 'katzenmensch', 'daemon', 'untoter', 'ork'] as const)
      for (const k of ['krieger', 'magier', 'bogenschuetze', 'heiler', 'schurke', 'barde', 'beschwoerer'] as const)
        for (const s of STAT_IDS) expect(basisWerte(v, k, s)[s]).toBeLessThanOrEqual(BALANCE.maxStart);
  });
});

describe('Skillpunkte', () => {
  it('Punkte verteilen und zurücknehmen', () => {
    let c = held();
    expect(punkteUebrig(c)).toBe(BALANCE.startpunkte);
    c = punktAendern(c, 'charisma', 1);
    expect(grundWerte(c).charisma).toBe(BALANCE.grundwert + 1);
    expect(punkteUebrig(c)).toBe(BALANCE.startpunkte - 1);
    c = punktAendern(c, 'charisma', -1);
    expect(punkteUebrig(c)).toBe(BALANCE.startpunkte);
    expect(kannSenken(c, 'charisma')).toBe(false);
  });
  it('Obergrenze bei der Erstellung', () => {
    let c = held();
    for (let i = 0; i < 10; i++) c = punktAendern(c, 'staerke', 1);
    expect(grundWerte(c).staerke).toBe(BALANCE.maxStart);
    expect(kannErhoehen(c, 'staerke')).toBe(false);
  });
  it('keine Punkte mehr übrig', () => {
    let c = held();
    for (const s of ['charisma', 'glauben', 'intelligenz', 'wahrnehmung', 'geschick'] as const) {
      c = punktAendern(c, s, 1);
      c = punktAendern(c, s, 1);
    }
    expect(punkteUebrig(c)).toBe(0);
    expect(kannErhoehen(c, 'initiative')).toBe(false);
  });
  it('mehr Punkte mit höherem Level, ohne Obergrenze', () => {
    const c = held({ level: 3 });
    expect(punkteUebrig(c)).toBe(BALANCE.startpunkte + 2 * BALANCE.punkteProLevel);
    expect(kannErhoehen({ ...c, punkte: { staerke: 3 } }, 'staerke')).toBe(true);
  });
  it('Klassenwechsel kappt zu hohe Punkte', () => {
    let c = held({ klasse: 'magier' });
    for (let i = 0; i < 4; i++) c = punktAendern(c, 'staerke', 1);
    c = punkteKappen({ ...c, klasse: 'krieger' });
    expect(grundWerte(c).staerke).toBeLessThanOrEqual(BALANCE.maxStart);
  });
});

describe('Abgeleitete Werte', () => {
  it('Leben, Mana, Bewegung', () => {
    const c = held();
    const w = gesamtWerte(c);
    const a = abgeleitet(c, w);
    expect(a.leben).toBe(14 + w.ausdauer * 3);
    expect(a.mana).toBe(0);
    expect(a.bewegung).toBe(3 + Math.round(w.ausdauer / 3));
    const m = held({ klasse: 'magier', volk: 'elf' });
    expect(abgeleitet(m, gesamtWerte(m)).mana).toBe(10 + gesamtWerte(m).intelligenz * 2);
  });
});

describe('Effekte und Boni (Abschnitt 25)', () => {
  it('temporärer Effekt zählt bis zum Ende des nächsten Kampfes', () => {
    const c = held({ effekte: [{ id: 'e1', stat: 'staerke', wert: 2, dauer: 'naechsterKampf', zeit: 'x' }] });
    expect(gesamtWerte(c).staerke).toBe(grundWerte(c).staerke + 2);
    const nach = effekteBeenden(c, 'naechsterKampf');
    expect(gesamtWerte(nach).staerke).toBe(grundWerte(c).staerke);
    expect(nach.effekte![0].abgelaufen).toBe(true);
    expect(effekteBeenden(nach, 'rast')).toBe(nach);
  });
  it('dauerhafter Bonus zählt zum Grundwert', () => {
    expect(grundWerte(held({ boni: { charisma: 1 } })).charisma).toBe(BALANCE.grundwert + 1);
  });
  it('negative Effekte gehen nicht unter das Minimum', () => {
    expect(gesamtWerte(held({ effekte: [{ id: 'e', stat: 'charisma', wert: -10, dauer: 'rast', zeit: 'x' }] })).charisma).toBe(BALANCE.minWert);
  });
});

describe('Level und EP', () => {
  it('100 EP für Level 2, dann 150 mehr für Level 3', () => {
    expect(levelAusEp(0)).toEqual({ level: 1, imLevel: 0, bisNaechstes: 100 });
    expect(levelAusEp(99).level).toBe(1);
    expect(levelAusEp(100)).toEqual({ level: 2, imLevel: 0, bisNaechstes: 150 });
    expect(levelAusEp(250).level).toBe(3);
    expect(levelAusEp(449).level).toBe(3);
    expect(levelAusEp(450).level).toBe(4);
  });
  it('Mensch lernt schneller', () => {
    expect(epGutschrift('mensch', 50)).toBe(55);
    expect(epGutschrift('elf', 50)).toBe(50);
  });
});

describe('Erstellung', () => {
  it('meldet fehlende Schritte in Reihenfolge', () => {
    const c: Charakter = { ...held(), volk: undefined, geschlecht: undefined, klasse: undefined, name: '' };
    expect(erstellungFehlt(c)).toEqual(['Volk', 'Geschlecht', 'Klasse', 'Name']);
    expect(erstellungFehlt(held({ volk: 'mensch' }))).toEqual(['freier Bonus']);
    expect(erstellungFehlt(held())).toEqual([]);
  });
  it('Schnellanlage: vollständig, alle Punkte verteilt, Obergrenze eingehalten', () => {
    let n = 0;
    const zufall = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 30; i++) {
      const c = schnellanlage(held({ volk: undefined, klasse: undefined, geschlecht: undefined, name: 'Testspieler 1' }), zufall);
      expect(erstellungFehlt(c)).toEqual([]);
      expect(punkteUebrig(c)).toBe(0);
      for (const s of STAT_IDS) expect(grundWerte(c)[s]).toBeLessThanOrEqual(BALANCE.maxStart);
    }
  });
});

describe('Mana erklärt', () => {
  it('Rechenweg nennt den höheren Wert und stimmt mit dem Mana überein', () => {
    const c = held({ klasse: 'heiler' });
    const w = gesamtWerte(c);
    const stat = Math.max(w.intelligenz, w.glauben);
    expect(manaRechnung(c, w)).toBe(`8 (Heiler) + 2 × ${stat} (Glauben)`);
    expect(abgeleitet(c, w).mana).toBe(8 + 2 * stat);
    expect(manaRechnung(held({ klasse: 'krieger' }), w)).toBeUndefined();
  });
});
