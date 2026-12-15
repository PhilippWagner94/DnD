import { describe, expect, it } from 'vitest';
import { alsBackup, BackupFehler, backupDateiname, leseBackup } from './backup';
import { neuesGeraet } from './rolle';

const JETZT = new Date('2026-12-15T20:00:00Z');

describe('Backup', () => {
  const daten = {
    charaktere: [
      { id: 'c1', geaendert: JETZT.toISOString(), geaendertVon: 'g1', name: 'Gröndal', istTest: false, level: 2, ep: 120, missionen: ['sudeki'] },
    ],
  };
  it('Export und Import ergeben denselben Stand, ohne PIN', () => {
    const g = { ...neuesGeraet('g1', 'Philipp'), pinHash: 'geheim' };
    const datei = alsBackup(daten, g, JETZT, '0.1.0');
    const text = JSON.stringify(datei);
    expect(text).not.toContain('geheim');
    const zurueck = leseBackup(text);
    expect(zurueck.daten).toEqual(daten);
    expect(zurueck.geraet?.name).toBe('Philipp');
    expect(zurueck.format).toBe('dnd-pwa');
  });
  it('fremde oder neuere Dateien werden abgelehnt', () => {
    expect(() => leseBackup('kein json')).toThrow(BackupFehler);
    expect(() => leseBackup(JSON.stringify({ format: 'weltreise', version: 1 }))).toThrow('keine Backup-Datei');
    expect(() => leseBackup(JSON.stringify({ format: 'dnd-pwa', version: 99 }))).toThrow('Version 99');
  });
  it('ergänzt fehlende Felder älterer Dateien', () => {
    const alt = { format: 'dnd-pwa', version: 1, daten: { charaktere: [{ id: 'c1', name: 'A', geaendert: 'x' }] } };
    const c = leseBackup(JSON.stringify(alt)).daten.charaktere[0];
    expect(c).toMatchObject({ istTest: false, level: 1, ep: 0, missionen: [] });
  });
  it('unvollständiger Charakter wird gemeldet', () => {
    const kaputt = { format: 'dnd-pwa', version: 1, daten: { charaktere: [{ name: 'ohne id' }] } };
    expect(() => leseBackup(JSON.stringify(kaputt))).toThrow('unvollständig');
  });
  it('Dateiname', () => {
    expect(backupDateiname(JETZT)).toBe('dnd-backup-2026-12-15.dnd.json');
  });
});
