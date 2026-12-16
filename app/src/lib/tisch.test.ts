import { describe, expect, it } from 'vitest';
import { missionSetzen, spielleitungEintragen, spielleitungFreigeben, spielleitungStatus, type Tisch } from './tisch';

const JETZT = new Date('2026-12-15T20:00:00Z');
const philipp = { id: 'g1', name: 'Philipp', testmodus: false };
const luise = { id: 'g2', name: 'Luise', testmodus: false };

describe('Spielleitung am Tisch', () => {
  it('frei, ich, andere', () => {
    expect(spielleitungStatus(null, 'g1')).toEqual({ art: 'frei' });
    const t = spielleitungEintragen(null, philipp, JETZT)!;
    expect(spielleitungStatus(t, 'g1')).toEqual({ art: 'ich' });
    expect(spielleitungStatus(t, 'g2')).toEqual({ art: 'andere', name: 'Philipp', seit: JETZT.toISOString() });
  });
  it('erneutes Eintragen ohne Änderung schreibt nichts', () => {
    const t = spielleitungEintragen(null, philipp, JETZT)!;
    expect(spielleitungEintragen(t, philipp, JETZT)).toBeNull();
  });
  it('Übernehmen ersetzt die alte Spielleitung, Mission bleibt', () => {
    const t = missionSetzen(null, philipp, 'sudeki', JETZT)!;
    const neu = spielleitungEintragen(t, luise, JETZT)!;
    expect(neu.spielleitung?.name).toBe('Luise');
    expect(neu.missionId).toBe('sudeki');
  });
  it('Freigeben darf nur die eingetragene Spielleitung', () => {
    const t = spielleitungEintragen(null, philipp, JETZT)!;
    expect(spielleitungFreigeben(t, 'g2')).toBeNull();
    expect(spielleitungFreigeben(t, 'g1')?.spielleitung).toBeUndefined();
  });
});

describe('missionSetzen', () => {
  it('trägt beim ersten Mal auch die Spielleitung ein', () => {
    const t = missionSetzen(null, philipp, 'sudeki', JETZT)!;
    expect(t.missionId).toBe('sudeki');
    expect(t.spielleitung?.geraetId).toBe('g1');
  });
  it('ein anderes Gerät darf die Mission nicht ändern', () => {
    const t = missionSetzen(null, philipp, 'sudeki', JETZT);
    expect(missionSetzen(t, luise, undefined, JETZT)).toBeNull();
  });
  it('gleiche Mission noch einmal: nichts zu schreiben', () => {
    const t = missionSetzen(null, philipp, 'sudeki', JETZT);
    expect(missionSetzen(t, philipp, 'sudeki', JETZT)).toBeNull();
  });
  it('Testmodus wird am Tisch vermerkt', () => {
    const t = missionSetzen(null, { ...philipp, testmodus: true }, 'sudeki', JETZT) as Tisch;
    expect(t.istTest).toBe(true);
  });
});

describe('WLAN-Modus', () => {
  it('nur die Spielleitung schaltet ihn, doppelt wird nicht geschrieben', async () => {
    const { lanSetzen } = await import('./tisch');
    const t = { format: 'dnd-tisch' as const, version: 1 as const, spielleitung: { geraetId: 'sl', name: 'P', seit: 'x' }, geaendert: 'x' };
    expect(lanSetzen(t, 'andere', true)).toBeNull();
    const an = lanSetzen(t, 'sl', true)!;
    expect(an.lan?.hostId).toBe('sl');
    expect(lanSetzen(an, 'sl', true)).toBeNull();
    expect(lanSetzen(an, 'sl', false)!.lan).toBeUndefined();
    expect(lanSetzen(t, 'sl', false)).toBeNull();
  });
});
