import { describe, expect, it } from 'vitest';
import { alsDatei, ausDatei, charakterZusammenfuehren, eigeneCharaktere, fernUebernehmen, fremdeCharaktere, wirdHochgeladen } from './charaktere';
import { neuesGeraet } from './rolle';
import type { Charakter } from './typen';

function c(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: '2026-12-16T10:00:00Z', geaendertVon: 'g1', name: 'Luise', istTest: false, level: 1, ep: 0, missionen: [], besitzer: 'g1', ...teil };
}
const g1 = neuesGeraet('g1');

describe('Charakter-Datei', () => {
  it('hin und zurück', () => {
    expect(ausDatei(JSON.parse(JSON.stringify(alsDatei(c()))))).toEqual(c());
  });
  it('fremde oder kaputte Dateien werden ignoriert', () => {
    expect(ausDatei({ format: 'x' })).toBeNull();
    expect(ausDatei({ format: 'dnd-charakter', version: 1, charakter: { name: 'ohne id' } })).toBeNull();
    expect(ausDatei(null)).toBeNull();
  });
});

describe('charakterZusammenfuehren', () => {
  it('neuere Fassung gewinnt bei normalen Feldern', () => {
    const alt = c({ ep: 10 });
    const neu = c({ ep: 30, geaendert: '2026-12-16T11:00:00Z' });
    expect(charakterZusammenfuehren(alt, neu)!.ep).toBe(30);
    expect(charakterZusammenfuehren(neu, alt)!.ep).toBe(30);
  });
  it('Belohnung der Spielleitung und Änderung des Spielers bleiben beide erhalten', () => {
    const spieler = c({ name: 'Luise die Kühne', geaendert: '2026-12-16T12:00:00Z' });
    const sl = c({ belohnungen: [{ id: 'b1', zeit: 'x', art: 'ep', wert: 10, grund: 'gute Idee' }], geaendert: '2026-12-16T11:00:00Z' });
    const m = charakterZusammenfuehren(spieler, sl)!;
    expect(m.name).toBe('Luise die Kühne');
    expect(m.belohnungen?.map((b) => b.id)).toEqual(['b1']);
  });
  it('ein abgelaufener Effekt bleibt abgelaufen', () => {
    const e = { id: 'e1', stat: 'staerke' as const, wert: 2, dauer: 'naechsterKampf' as const, zeit: 'x' };
    const a = c({ effekte: [e] });
    const b = c({ effekte: [{ ...e, abgelaufen: true }], geaendert: '2026-12-16T09:00:00Z' });
    expect(charakterZusammenfuehren(a, b)!.effekte![0].abgelaufen).toBe(true);
  });
});

describe('fernUebernehmen', () => {
  it('neue und geänderte Charaktere kommen dazu, Testcharaktere aus dem Repo nicht', () => {
    const lokal = [c()];
    const fern = [c({ id: 'c2', name: 'Georg', besitzer: 'g2' }), c({ ep: 50, geaendert: '2026-12-16T11:00:00Z' }), c({ id: 't', istTest: true })];
    const e = fernUebernehmen(lokal, fern);
    expect(e.geaendert.sort()).toEqual(['c1', 'c2']);
    expect(e.liste.find((x) => x.id === 'c1')!.ep).toBe(50);
    expect(e.liste.some((x) => x.id === 't')).toBe(false);
  });
  it('nichts Neues: keine Änderung', () => {
    expect(fernUebernehmen([c()], [c()]).geaendert).toEqual([]);
  });
});

describe('Besitz', () => {
  const liste = [c(), c({ id: 'c2', besitzer: 'g2', name: 'Georg' }), c({ id: 't1', istTest: true }), c({ id: 'weg', geloescht: true })];
  it('eigene und fremde Charaktere', () => {
    expect(eigeneCharaktere(liste, g1).map((x) => x.id)).toEqual(['c1']);
    expect(fremdeCharaktere(liste, g1).map((x) => x.id)).toEqual(['c2']);
  });
  it('nur eigene echte Charaktere werden hochgeladen', () => {
    expect(wirdHochgeladen(c(), g1)).toBe(true);
    expect(wirdHochgeladen(c({ istTest: true }), g1)).toBe(false);
    expect(wirdHochgeladen(c({ besitzer: 'g2' }), g1)).toBe(false);
  });
});
