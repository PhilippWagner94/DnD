import { describe, expect, it } from 'vitest';
import { geaenderteEintraege, limitHinweis, naechsteAbfrage, TAKT } from './takt';

const T = 1_800_000_000_000;

describe('Abfrage-Takt', () => {
  it('im Spiel schnell, sonst langsam', () => {
    expect(naechsteAbfrage({ imSpiel: true, sichtbar: true, jetzt: T })).toBe(TAKT.imSpielMs);
    expect(naechsteAbfrage({ imSpiel: false, sichtbar: true, jetzt: T })).toBe(TAKT.sonstMs);
    expect(TAKT.imSpielMs).toBeGreaterThanOrEqual(3000);
    expect(TAKT.imSpielMs).toBeLessThanOrEqual(5000);
    expect(TAKT.sonstMs).toBeGreaterThanOrEqual(15000);
    expect(TAKT.sonstMs).toBeLessThanOrEqual(30000);
  });
  it('im Hintergrund pausiert', () => {
    expect(naechsteAbfrage({ imSpiel: true, sichtbar: false, jetzt: T })).toBeNull();
  });
  it('nach Limit-Fehler warten bis zur Freigabe', () => {
    expect(naechsteAbfrage({ imSpiel: true, sichtbar: true, gesperrtBis: T + 90_000, jetzt: T })).toBe(90_000);
  });
  it('genug Kontingent: normaler Takt', () => {
    expect(naechsteAbfrage({ imSpiel: true, sichtbar: true, limit: { rest: 4000, reset: T + 3_600_000 }, jetzt: T })).toBe(TAKT.imSpielMs);
  });
  it('knappes Kontingent: deutlich langsamer', () => {
    const ms = naechsteAbfrage({ imSpiel: true, sichtbar: true, limit: { rest: 200, reset: T + 1_800_000 }, jetzt: T })!;
    expect(ms).toBeGreaterThanOrEqual(TAKT.imSpielMs * 3);
  });
  it('fast leer: bis zum Zurücksetzen pausieren', () => {
    expect(naechsteAbfrage({ imSpiel: true, sichtbar: true, limit: { rest: 10, reset: T + 600_000 }, jetzt: T })).toBe(600_000);
  });
  it('abgelaufenes Limit-Fenster zählt nicht mehr', () => {
    expect(naechsteAbfrage({ imSpiel: false, sichtbar: true, limit: { rest: 0, reset: T - 1 }, jetzt: T })).toBe(TAKT.sonstMs);
  });
  it('Hinweis nur bei knappem Kontingent', () => {
    expect(limitHinweis({ rest: 4000, reset: T + 1000 }, T)).toBeUndefined();
    expect(limitHinweis({ rest: 100, reset: T + 600_000 }, T)).toContain('knapp');
    expect(limitHinweis({ rest: 5, reset: T + 600_000 }, T)).toContain('pausiert ca. 10 Min');
  });
});

describe('Änderungen im Ordner dnd/', () => {
  it('meldet neue, geänderte und verschwundene Einträge', () => {
    const a = geaenderteEintraege(new Map(), [{ name: 'tisch.json', sha: '1' }, { name: 'missionen', sha: 'm1' }]);
    expect([...a.geaendert]).toEqual(['tisch.json', 'missionen']);
    const b = geaenderteEintraege(a.stand, [{ name: 'tisch.json', sha: '1' }, { name: 'missionen', sha: 'm2' }, { name: 'charaktere', sha: 'c1' }]);
    expect([...b.geaendert].sort()).toEqual(['charaktere', 'missionen']);
    expect([...geaenderteEintraege(b.stand, [{ name: 'tisch.json', sha: '1' }]).geaendert].sort()).toEqual(['charaktere', 'missionen']);
    expect(geaenderteEintraege(b.stand, [...b.stand].map(([name, sha]) => ({ name, sha }))).geaendert.size).toBe(0);
  });
});
