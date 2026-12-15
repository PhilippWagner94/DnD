import type { Charakter, Daten, Geraet } from './typen';

// Backup der lokalen Daten als JSON-Datei mit Formatkennung und Version (Muster aus Unterrichtsorganizer/Weltreise).
// Der Token ist nicht enthalten (eigener Speicherschlüssel), die PIN ebenfalls nicht.

export const BACKUP_FORMAT = 'dnd-pwa';
export const BACKUP_VERSION = 1;

export interface BackupDatei {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportiert: string;
  appVersion?: string;
  daten: Daten;
  /** Gerätezustand ohne PIN; beim Import optional übernommen */
  geraet?: Omit<Geraet, 'pinHash'>;
}

export class BackupFehler extends Error {}

export function alsBackup(daten: Daten, geraet: Geraet | undefined, jetzt = new Date(), appVersion?: string): BackupDatei {
  let ohnePin: Omit<Geraet, 'pinHash'> | undefined;
  if (geraet) {
    const { pinHash: _pin, ...rest } = geraet;
    ohnePin = rest;
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportiert: jetzt.toISOString(), appVersion, daten, geraet: ohnePin };
}

export function backupDateiname(jetzt = new Date()): string {
  return `dnd-backup-${jetzt.toISOString().slice(0, 10)}.dnd.json`;
}

/** Fehlende Felder ergänzen, damit ältere Dateien zum aktuellen Modell passen. */
export function normalisiereCharakter(c: Partial<Charakter>): Charakter {
  if (!c.id || !c.name || !c.geaendert) throw new BackupFehler('Ein Charakter in der Datei ist unvollständig (id, name, geaendert).');
  return {
    ...c,
    id: c.id,
    name: c.name,
    geaendert: c.geaendert,
    geaendertVon: c.geaendertVon ?? 'import',
    istTest: c.istTest ?? false,
    level: c.level ?? 1,
    ep: c.ep ?? 0,
    missionen: Array.isArray(c.missionen) ? c.missionen : [],
  };
}

export function leseBackup(text: string): BackupDatei {
  let d: Partial<BackupDatei>;
  try {
    d = JSON.parse(text);
  } catch {
    throw new BackupFehler('Die Datei ist kein gültiges JSON.');
  }
  if (d?.format !== BACKUP_FORMAT) throw new BackupFehler('Das ist keine Backup-Datei dieser App.');
  if (typeof d.version !== 'number' || d.version > BACKUP_VERSION) {
    throw new BackupFehler(`Unbekannte Version ${String(d.version)}. Bitte die App aktualisieren.`);
  }
  const roh = Array.isArray(d.daten?.charaktere) ? d.daten.charaktere : [];
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportiert: d.exportiert ?? '',
    appVersion: d.appVersion,
    daten: { charaktere: roh.map(normalisiereCharakter) },
    geraet: d.geraet,
  };
}
