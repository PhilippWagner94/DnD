import { describe, expect, it } from 'vitest';
import { gebietErzeugen, gebietRaten, GEBIET_NAME, seedAus, type GebietArt } from './gebiet';

describe('Gebietskarte', () => {
  it('rät die Art aus dem Text', () => {
    expect(gebietRaten('Am Ufer der Insel')).toBe('kueste');
    expect(gebietRaten('Der Pass am Gipfel')).toBe('berge');
    expect(gebietRaten('Im dunklen Stollen')).toBe('hoehle');
    expect(gebietRaten('Durch den Wald')).toBe('wald');
    expect(gebietRaten('irgendwo')).toBe('kueste');
  });

  it('erzeugt für jeden Seed dieselbe Karte', () => {
    const s = seedAus('sudeki-1');
    expect(gebietErzeugen('wald', s)).toEqual(gebietErzeugen('wald', s));
    expect(seedAus('a')).not.toBe(seedAus('b'));
  });

  it('liefert für jede Art Formen und eine Gruppe im Bild', () => {
    for (const art of Object.keys(GEBIET_NAME) as GebietArt[]) {
      const g = gebietErzeugen(art, 42);
      expect(g.formen.length).toBeGreaterThan(0);
      expect(g.gruppe.x).toBeGreaterThanOrEqual(0);
      expect(g.gruppe.x).toBeLessThanOrEqual(g.breite);
      expect(g.gruppe.y).toBeGreaterThanOrEqual(0);
      expect(g.gruppe.y).toBeLessThanOrEqual(g.hoehe);
    }
  });
});
