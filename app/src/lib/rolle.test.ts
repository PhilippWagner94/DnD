import { describe, expect, it } from 'vitest';
import {
  darfSteuern,
  neuesGeraet,
  RollenFehler,
  rollenName,
  rollenOptionen,
  rolleWaehlen,
  rolleZuruecksetzen,
  setzeTestmodus,
  sichtbareCharaktere,
  steuertFremd,
  testdatenLoeschen,
  testspielerErgaenzen,
  wechsleAktiveRolle,
} from './rolle';
import type { Charakter } from './typen';

function charakter(teil: Partial<Charakter> = {}): Charakter {
  return {
    id: 'c1',
    geaendert: '2026-12-15T10:00:00.000Z',
    geaendertVon: 'g2',
    name: 'Luise',
    istTest: false,
    level: 1,
    ep: 0,
    missionen: [],
    ...teil,
  };
}

const sl = rolleWaehlen(neuesGeraet('g1', 'Philipp'), 'spielleitung');
const spieler = { ...rolleWaehlen(neuesGeraet('g2', 'Luise'), 'spieler'), spielerId: 'c1' };

describe('Rollenwahl', () => {
  it('Spielleitung startet in der Spielleiter-Sicht, Testmodus aus', () => {
    expect(sl.aktiveRolle).toEqual({ art: 'spielleitung' });
    expect(sl.testmodus).toBe(false);
  });
  it('Rollenwechsel setzt den Testmodus zurück', () => {
    const test = setzeTestmodus(sl, true);
    expect(rolleWaehlen(test, 'spieler').testmodus).toBe(false);
    expect(rolleZuruecksetzen(test).rolle).toBeUndefined();
  });
  it('PIN bleibt beim Zurücksetzen erhalten', () => {
    expect(rolleZuruecksetzen({ ...sl, pinHash: 'x' }).pinHash).toBe('x');
  });
});

describe('Testmodus', () => {
  it('nur die Spielleitung darf ihn einschalten', () => {
    expect(() => setzeTestmodus(spieler, true)).toThrow(RollenFehler);
    expect(setzeTestmodus(sl, true).testmodus).toBe(true);
  });
  it('Ausschalten führt zurück zur Spielleiter-Sicht', () => {
    const g = { ...setzeTestmodus(sl, true), aktiveRolle: { art: 'spieler' as const, id: 't1' } };
    expect(setzeTestmodus(g, false).aktiveRolle).toEqual({ art: 'spielleitung' });
  });
});

describe('darfSteuern', () => {
  const echt = charakter();
  const test = charakter({ id: 't1', istTest: true, name: 'Testspieler 1' });
  it('Spieler steuert nur die eigene Figur', () => {
    expect(darfSteuern(spieler, echt)).toBe(true);
    expect(darfSteuern(spieler, charakter({ id: 'c2' }))).toBe(false);
    expect(darfSteuern(spieler, test)).toBe(false);
  });
  it('Spielleitung ohne Testmodus steuert niemanden', () => {
    expect(darfSteuern(sl, echt)).toBe(false);
    expect(darfSteuern(sl, test)).toBe(false);
  });
  it('Spielleitung im Testmodus darf Testspieler und echte Spieler übernehmen', () => {
    const g = setzeTestmodus(sl, true);
    expect(darfSteuern(g, test)).toBe(true);
    expect(darfSteuern(g, echt)).toBe(true);
  });
  it('gelöschte Figuren nie', () => {
    expect(darfSteuern(setzeTestmodus(sl, true), charakter({ geloescht: true }))).toBe(false);
  });
});

describe('Umschalter in der Kopfzeile', () => {
  const liste = testspielerErgaenzen([charakter()], 'g1', new Date('2026-12-15T12:00:00Z'));
  it('ohne Testmodus keine Auswahl', () => {
    expect(rollenOptionen(sl, liste)).toEqual([]);
    expect(rollenOptionen(spieler, liste)).toEqual([]);
  });
  it('im Testmodus: Spielleitung, dann Testspieler, dann echte Spieler', () => {
    const labels = rollenOptionen(setzeTestmodus(sl, true), liste).map((o) => o.label);
    expect(labels).toEqual(['Spielleitung', 'Testspieler 1', 'Testspieler 2', 'Testspieler 3', 'Luise']);
  });
  it('Wechsel auf Testspieler und zurück', () => {
    const g = setzeTestmodus(sl, true);
    const als = wechsleAktiveRolle(g, { art: 'spieler', id: 'test-g1-2' }, liste);
    expect(rollenName(als, liste)).toBe('Testspieler 2');
    expect(steuertFremd(als)).toBe(true);
    expect(rollenName(wechsleAktiveRolle(als, { art: 'spielleitung' }, liste), liste)).toBe('Spielleitung');
  });
  it('Wechsel ohne Testmodus wird abgelehnt', () => {
    expect(() => wechsleAktiveRolle(sl, { art: 'spieler', id: 'test-g1-1' }, liste)).toThrow(RollenFehler);
    expect(() => wechsleAktiveRolle(spieler, { art: 'spielleitung' }, liste)).toThrow(RollenFehler);
    expect(() => wechsleAktiveRolle(spieler, { art: 'spieler', id: 'test-g1-1' }, liste)).toThrow(RollenFehler);
  });
  it('unbekannte Figur wird abgelehnt', () => {
    expect(() => wechsleAktiveRolle(setzeTestmodus(sl, true), { art: 'spieler', id: 'gibtsnicht' }, liste)).toThrow(RollenFehler);
  });
});

describe('Testdaten', () => {
  it('Testspieler werden nur einmal angelegt', () => {
    const a = testspielerErgaenzen([], 'g1');
    expect(a).toHaveLength(3);
    expect(a.every((c) => c.istTest && c.gesteuertVon === 'spielleitung')).toBe(true);
    expect(testspielerErgaenzen(a, 'g1')).toBe(a);
  });
  it('Löschen entfernt nur Testcharaktere und setzt die Rolle zurück', () => {
    const liste = testspielerErgaenzen([charakter()], 'g1');
    const g = wechsleAktiveRolle(setzeTestmodus(sl, true), { art: 'spieler', id: 'test-g1-1' }, liste);
    const e = testdatenLoeschen(liste, g);
    expect(e.charaktere.map((c) => c.id)).toEqual(['c1']);
    expect(e.geraet.aktiveRolle).toEqual({ art: 'spielleitung' });
  });
  it('Gruppenliste zeigt Testcharaktere nur im Testmodus', () => {
    const liste = testspielerErgaenzen([charakter()], 'g1');
    expect(sichtbareCharaktere(liste, false).map((c) => c.name)).toEqual(['Luise']);
    expect(sichtbareCharaktere(liste, true)).toHaveLength(4);
  });
});
