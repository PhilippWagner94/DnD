import { useSyncExternalStore } from 'react';
import { alsBackup, leseBackup, type BackupDatei } from '../lib/backup';
import { fernUebernehmen, wirdHochgeladen } from '../lib/charaktere';
import { neuesGeraet } from '../lib/rolle';
import { LEER, type Charakter, type Daten, type Geraet } from '../lib/typen';

// Speicher: je ein JSON in localStorage (Muster aus Japanisch/Weltreise).
// Alle Apps auf philippwagner94.github.io teilen sich den localStorage → Schlüssel mit Präfix „dnd:“.
// Token und Gerätezustand liegen getrennt von den Daten: der Token landet nie im Export oder im Repo.

const KEY_DATEN = 'dnd:daten:v1';
const KEY_GERAET = 'dnd:geraet:v1';
const KEY_TOKEN = 'dnd:token:v1';
const KEY_SYNCINFO = 'dnd:syncinfo:v1';
/** IDs eigener Charaktere, die noch hochgeladen werden müssen */
const KEY_OFFEN = 'dnd:offen:v1';

export interface SyncInfo {
  /** Ablaufdatum des Tokens (ISO-Datum), wenn GitHub es meldet */
  tokenAblauf?: string;
  /** letzter erfolgreicher Abgleich */
  letzterAbgleich?: string;
  /** zuletzt gelesener Tisch (für den Start ohne Netz) */
  tisch?: unknown;
}

export function neueId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function lies<T>(key: string, fallback: T): T {
  try {
    const t = localStorage.getItem(key);
    return t ? (JSON.parse(t) as T) : fallback;
  } catch {
    return fallback;
  }
}

function schreib(key: string, wert: unknown) {
  try {
    if (wert === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, typeof wert === 'string' ? wert : JSON.stringify(wert));
  } catch (e) {
    console.error('Speichern fehlgeschlagen', e);
  }
}

function ladeGeraet(): Geraet {
  const g = lies<Partial<Geraet> | null>(KEY_GERAET, null);
  if (g?.id) return { ...neuesGeraet(g.id), ...g } as Geraet;
  const neu = neuesGeraet(neueId());
  schreib(KEY_GERAET, neu);
  return neu;
}

interface Stand {
  daten: Daten;
  geraet: Geraet;
  token: string;
  syncInfo: SyncInfo;
  /** Spielleiter-Bereich in dieser Sitzung entsperrt (nicht gespeichert) */
  entsperrt: boolean;
}

let stand: Stand = {
  daten: lies(KEY_DATEN, LEER),
  geraet: ladeGeraet(),
  token: (() => {
    try {
      return localStorage.getItem(KEY_TOKEN) ?? '';
    } catch {
      return '';
    }
  })(),
  syncInfo: lies(KEY_SYNCINFO, {}),
  entsperrt: false,
};

const hoerer = new Set<() => void>();
function melde() {
  for (const h of hoerer) h();
}
function abonniere(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

// Änderungen aus einem anderen Tab übernehmen
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY_DATEN) stand = { ...stand, daten: lies(KEY_DATEN, LEER) };
    else if (e.key === KEY_GERAET) stand = { ...stand, geraet: ladeGeraet() };
    else return;
    melde();
  });
}

export function useStand(): Stand {
  return useSyncExternalStore(abonniere, () => stand);
}
export function holeStand(): Stand {
  return stand;
}

export function setzeDaten(f: (d: Daten) => Daten) {
  const daten = f(stand.daten);
  stand = { ...stand, daten };
  schreib(KEY_DATEN, daten);
  melde();
}

const aenderungsHoerer = new Set<() => void>();
/** Wird aufgerufen, wenn ein eigener Charakter lokal geändert wurde (Auslöser für den Upload). */
export function beiLokalerAenderung(h: () => void) {
  aenderungsHoerer.add(h);
  return () => aenderungsHoerer.delete(h);
}

let offen: string[] = lies<string[]>(KEY_OFFEN, []);
export function offeneUploads(): string[] {
  return offen;
}
export function uploadErledigt(id: string) {
  offen = offen.filter((x) => x !== id);
  schreib(KEY_OFFEN, offen);
}

/** Host im WLAN-Modus: fremden Charakter zum Hochladen vormerken. */
export function uploadVormerken(id: string) {
  if (offen.includes(id)) return;
  offen = [...offen, id];
  schreib(KEY_OFFEN, offen);
}

export function abonniereStand(h: () => void) {
  return abonniere(h);
}

/** Charaktere über WLAN empfangen (Testcharaktere bleiben lokal). Liefert die geänderten IDs. */
export function charaktereEmpfangen(liste: Charakter[]): string[] {
  const e = fernUebernehmen(stand.daten.charaktere, liste);
  if (e.geaendert.length) setzeDaten((d) => ({ ...d, charaktere: e.liste }));
  return e.geaendert;
}

/** Charakter anlegen oder ändern (mit Zeitstempel). Eigene echte Charaktere werden danach hochgeladen. */
export function charakterSpeichern(c: Charakter): Charakter {
  const neu: Charakter = { ...c, geaendert: new Date().toISOString(), geaendertVon: stand.geraet.id };
  setzeDaten((d) => ({ ...d, charaktere: [...d.charaktere.filter((x) => x.id !== c.id), neu] }));
  if (wirdHochgeladen(neu, stand.geraet)) {
    if (!offen.includes(neu.id)) offen = [...offen, neu.id];
    schreib(KEY_OFFEN, offen);
    for (const h of aenderungsHoerer) h();
  }
  return neu;
}

export function holeCharakter(id: string | undefined): Charakter | undefined {
  return stand.daten.charaktere.find((c) => c.id === id);
}

export function setzeGeraet(f: (g: Geraet) => Geraet) {
  const geraet = f(stand.geraet);
  stand = { ...stand, geraet };
  schreib(KEY_GERAET, geraet);
  melde();
}

export function setzeToken(token: string) {
  stand = { ...stand, token: token.trim() };
  schreib(KEY_TOKEN, token.trim() || undefined);
  melde();
}

export function setzeSyncInfo(teil: Partial<SyncInfo>) {
  const syncInfo = { ...stand.syncInfo, ...teil };
  stand = { ...stand, syncInfo };
  schreib(KEY_SYNCINFO, syncInfo);
  melde();
}

export function setzeEntsperrt(entsperrt: boolean) {
  stand = { ...stand, entsperrt };
  melde();
}

export function exportieren(): BackupDatei {
  return alsBackup(stand.daten, stand.geraet, new Date(), __APP_VERSION__);
}

/** Import ersetzt die lokalen Daten. Geräte-ID, PIN und Token bleiben; Name und Rolle werden übernommen. */
export function importieren(text: string): BackupDatei {
  const b = leseBackup(text);
  setzeDaten(() => b.daten);
  if (b.geraet) {
    const { name, rolle, spielerId } = b.geraet;
    setzeGeraet((g) => ({ ...g, name: name ?? g.name, rolle: rolle ?? g.rolle, spielerId: spielerId ?? g.spielerId }));
  }
  return b;
}

/** Bittet den Browser, den Speicher nicht automatisch zu leeren (wichtig auf dem iPhone). */
export async function persistenterSpeicher(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* ignorieren */
  }
  return false;
}
