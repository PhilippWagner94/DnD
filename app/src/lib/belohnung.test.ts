import { describe, expect, it } from 'vitest';
import { BALANCE } from '../data/balance';
import { charakterZusammenfuehren } from './charaktere';
import { belohnungAnwenden, belohnungErstellen, BelohnungFehler, belohnungText, neueBelohnungen } from './belohnung';
import type { Charakter } from './typen';
import { aktiveEffekte, effekteBeenden, gesamtEp, gesamtWerte, grundWerte, inventarListe, punkteUebrig, stufe } from './werte';

const JETZT = new Date('2026-12-16T19:00:00Z');
function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: '2026-12-16T18:00:00Z', geaendertVon: 'g2', name: 'Lyra', istTest: false, level: 1, ep: 0, missionen: [], volk: 'elf', geschlecht: 'w', klasse: 'bogenschuetze', ...teil };
}

describe('Belohnungen erstellen', () => {
  it('EP, Stat und Gegenstand', () => {
    expect(belohnungErstellen({ art: 'ep', wert: 10, grund: ' gute Idee ' }, 'b1', 'Philipp', JETZT)).toEqual({ id: 'b1', zeit: JETZT.toISOString(), von: 'Philipp', grund: 'gute Idee', art: 'ep', wert: 10 });
    expect(belohnungErstellen({ art: 'stat', stat: 'staerke', wert: 2, dauer: 'naechsterKampf' }, 'b2', 'P', JETZT)).toMatchObject({ art: 'stat', stat: 'staerke', wert: 2, dauer: 'naechsterKampf' });
    expect(belohnungErstellen({ art: 'gegenstand', gegenstand: 'Frostdolch' }, 'b3', 'P', JETZT)).toMatchObject({ art: 'gegenstand', gegenstand: 'Frostdolch' });
  });
  it('unvollständige Eingaben werden abgelehnt', () => {
    expect(() => belohnungErstellen({ art: 'ep', wert: 0 }, 'b', 'P')).toThrow(BelohnungFehler);
    expect(() => belohnungErstellen({ art: 'gegenstand', gegenstand: ' ' }, 'b', 'P')).toThrow(BelohnungFehler);
  });
});

describe('Wirkung', () => {
  it('EP zählen mit Volksbonus, Level steigt', () => {
    let c = held({ volk: 'mensch', freierBonus: 'charisma' });
    c = belohnungAnwenden(c, belohnungErstellen({ art: 'ep', wert: 100 }, 'b1', 'P', JETZT));
    expect(gesamtEp(c)).toBe(110);
    expect(stufe(c)).toBe(2);
    expect(punkteUebrig(c)).toBe(BALANCE.startpunkte + BALANCE.punkteProLevel);
  });
  it('dauerhafter Stat zählt zum Grundwert', () => {
    const c = belohnungAnwenden(held(), belohnungErstellen({ art: 'stat', stat: 'charisma', wert: 1, dauer: 'dauerhaft' }, 'b', 'P', JETZT));
    expect(grundWerte(c).charisma).toBe(grundWerte(held()).charisma + 1);
  });
  it('temporärer Stat gilt bis nach dem nächsten Kampf', () => {
    const c = belohnungAnwenden(held(), belohnungErstellen({ art: 'stat', stat: 'staerke', wert: 2, dauer: 'naechsterKampf', grund: 'Kräutertrank' }, 'b', 'P', JETZT));
    expect(gesamtWerte(c).staerke).toBe(gesamtWerte(held()).staerke + 2);
    expect(aktiveEffekte(c)).toHaveLength(1);
    const nach = effekteBeenden(c, 'naechsterKampf');
    expect(gesamtWerte(nach).staerke).toBe(gesamtWerte(held()).staerke);
    expect(effekteBeenden(nach, 'naechsterKampf')).toBe(nach);
  });
  it('Gegenstand landet im Inventar', () => {
    const c = belohnungAnwenden(held({ inventar: ['Seil'] }), belohnungErstellen({ art: 'gegenstand', gegenstand: 'Frostdolch' }, 'b', 'P', JETZT));
    expect(inventarListe(c)).toEqual(['Seil', 'Frostdolch']);
  });
  it('doppelt angewendet zählt einmal', () => {
    const b = belohnungErstellen({ art: 'ep', wert: 10 }, 'b', 'P', JETZT);
    expect(gesamtEp(belohnungAnwenden(belohnungAnwenden(held(), b), b))).toBe(10);
  });
});

describe('gleichzeitige Änderungen (Spielleitung belohnt, Spieler verteilt Punkte)', () => {
  it('beides bleibt erhalten, egal wer neuer ist', () => {
    const sl = { ...belohnungAnwenden(held(), belohnungErstellen({ art: 'ep', wert: 25 }, 'b1', 'P', JETZT)), geaendert: '2026-12-16T19:00:00Z' };
    const spieler = { ...held({ punkte: { geschick: 1 } }), geaendert: '2026-12-16T19:00:05Z' };
    for (const m of [charakterZusammenfuehren(sl, spieler)!, charakterZusammenfuehren(spieler, sl)!]) {
      expect(gesamtEp(m)).toBe(25);
      expect(m.punkte?.geschick).toBe(1);
    }
  });
});

describe('Texte und Einblendung', () => {
  it('Kurztexte', () => {
    expect(belohnungText(belohnungErstellen({ art: 'ep', wert: 10 }, 'b', 'P'), { volk: 'mensch' })).toBe('+11 EP');
    expect(belohnungText(belohnungErstellen({ art: 'stat', stat: 'staerke', wert: 2, dauer: 'naechsterKampf' }, 'b', 'P'))).toBe('+2 Stärke bis nach dem nächsten Kampf');
    expect(belohnungText(belohnungErstellen({ art: 'gegenstand', gegenstand: 'Seil' }, 'b', 'P'))).toBe('🎁 Seil');
  });
  it('nur ungesehene Belohnungen', () => {
    const c = belohnungAnwenden(held(), belohnungErstellen({ art: 'ep', wert: 10 }, 'b1', 'P'));
    expect(neueBelohnungen(c, new Set()).map((b) => b.id)).toEqual(['b1']);
    expect(neueBelohnungen(c, new Set(['b1']))).toEqual([]);
  });
});
