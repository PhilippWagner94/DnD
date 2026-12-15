// Gemeinsame Datenmodelle. Phase 1 nutzt nur einen Teil, die Felder für Phase 2+ sind schon angelegt,
// damit sich das Format später nicht ändert (siehe docs/KONZEPT.md Abschnitte 3, 13, 19–21, 24).

/** Grundfelder jedes synchronisierten Datensatzes (Muster aus Weltreise). */
export interface Basis {
  /** UUID */
  id: string;
  /** ISO-Zeitpunkt der letzten Änderung */
  geaendert: string;
  /** Geräte-ID bzw. Name, wer zuletzt geändert hat */
  geaendertVon: string;
  /** Grabstein: gelöscht, bleibt aber im Abgleich, damit es nicht zurückkommt */
  geloescht?: true;
}

export type VolkId = 'mensch' | 'elf' | 'zwerg' | 'wolfsmensch' | 'katzenmensch' | 'daemon' | 'untoter' | 'ork';
export type Geschlecht = 'm' | 'w';
export type KlasseId = 'krieger' | 'magier' | 'bogenschuetze' | 'heiler' | 'schurke' | 'barde' | 'beschwoerer';
export type StatId = 'staerke' | 'geschick' | 'intelligenz' | 'glauben' | 'charisma' | 'ausdauer' | 'wahrnehmung' | 'initiative';

/** Charakter, unabhängig von der Mission (eigene Datei dnd/charaktere/<id>.json). */
export interface Charakter extends Basis {
  name: string;
  /** Testcharakter (Testmodus): zählt nicht für echte EP, wird bei „Testdaten löschen“ entfernt */
  istTest: boolean;
  /** Wer die Figur gerade steuert, wenn nicht der Besitzer (z. B. 'spielleitung' im Testmodus) */
  gesteuertVon?: 'spielleitung';
  /** Geräte-ID des Besitzers */
  besitzer?: string;
  volk?: VolkId;
  geschlecht?: Geschlecht;
  klasse?: KlasseId;
  level: number;
  ep: number;
  /** Selbst verteilte Skillpunkte je Stat (Phase 2) */
  punkte?: Partial<Record<StatId, number>>;
  /** IDs der gespielten Missionen (Missionshistorie) */
  missionen: string[];
}

export type WuerfelArt = 'W4' | 'W6' | 'W8' | 'W20' | 'W100';

/** Ein Wurf im Log dnd/missionen/<id>/wuerfe.json (Phase 3). Würfe werden nie geändert, nur angehängt. */
export interface Wurf {
  id: string;
  zeit: string;
  missionId: string;
  /** Charakter-ID oder 'spielleitung' */
  wer: string;
  /** wer tatsächlich getippt hat, wenn die Spielleitung im Testmodus steuert */
  gesteuertVon?: 'spielleitung';
  wuerfel: WuerfelArt;
  ergebnis: number;
  zielwert?: number;
  bonus?: number;
  verdeckt?: boolean;
  istTest?: boolean;
}

export interface WuerfelLog {
  format: 'dnd-wuerfe';
  version: 1;
  wuerfe: Wurf[];
}

/** Spielstand einer Mission (dnd/missionen/<id>/spiel.json), schreibt nur die Spielleitung. */
export interface Spielstand extends Basis {
  missionId: string;
  szeneId: string;
  /** freigegebene Szenen in Reihenfolge */
  verlauf: string[];
  istTest?: boolean;
}

/** Was auf diesem Gerät gespielt wird. */
export type AktiveRolle = { art: 'spielleitung' } | { art: 'spieler'; id?: string };

/** Gerätezustand: wird nie synchronisiert. */
export interface Geraet {
  /** zufällige ID dieses Geräts */
  id: string;
  /** Anzeigename (für den Hinweis „Spielleitung ist …“ und Commit-Nachrichten) */
  name: string;
  /** gewählte Rolle; fehlt = Startbildschirm */
  rolle?: 'spielleitung' | 'spieler';
  /** wer gerade gespielt wird (im Testmodus auch ein Testspieler) */
  aktiveRolle: AktiveRolle;
  testmodus: boolean;
  /** SHA-256 der Spielleiter-PIN */
  pinHash?: string;
  /** eigener Charakter (Phase 2) */
  spielerId?: string;
  /** zuletzt gewählte Mission (für die Spielleitung) */
  missionId?: string;
}

/** Lokaler Datenstand (ein JSON in localStorage). */
export interface Daten {
  charaktere: Charakter[];
}

export const LEER: Daten = { charaktere: [] };
