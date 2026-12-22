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

/** Schadensarten und Elemente (KONZEPT Abschnitt 6.3) für Resistenzen und Schwächen. */
export type Element = 'stich' | 'schnitt' | 'schlag' | 'magie' | 'wasser' | 'feuer' | 'pflanzen' | 'dunkelheit' | 'licht' | 'gift';

/** Wie lange ein temporärer Effekt gilt (KONZEPT Abschnitt 25). */
export type EffektDauer = 'naechsterKampf' | 'rast' | 'mission';

/** Temporäre Stat-Änderung (Belohnung, Trank, Verletzung). */
export interface Effekt {
  id: string;
  stat: StatId;
  wert: number;
  dauer: EffektDauer;
  grund?: string;
  zeit: string;
  /** abgelaufen (Grabstein, damit es beim Abgleich nicht zurückkommt) */
  abgelaufen?: true;
}

/** Freie Belohnung der Spielleitung (KONZEPT Abschnitt 25); Protokoll am Charakter. */
export interface Belohnung {
  id: string;
  zeit: string;
  /** leben: Heilung (+) oder Schaden (−), vom Besitzer-Handy übernommen; neustart: alles davor zählt nicht mehr (lib/neustart.ts); loeschung: Spielleitung hat den Charakter gelöscht */
  art: 'ep' | 'stat' | 'gegenstand' | 'leben' | 'neustart' | 'loeschung';
  wert?: number;
  stat?: StatId;
  /** bei Stat: dauerhaft oder temporär */
  dauer?: EffektDauer | 'dauerhaft';
  gegenstand?: string;
  /** selbst erstellter Gegenstand (Platz und Wirkung von der Spielleitung) */
  item?: import('../data/items').Item;
  grund?: string;
  /** Name der Spielleitung */
  von?: string;
}

/** Gegenstand, den ein Charakter einem anderen schenkt (Handel). */
export interface Geschenk {
  id: string;
  zeit: string;
  an: string;
  gegenstand: string;
  item?: import('../data/items').Item;
  /** Heilung statt Gegenstand (Heiler außerhalb des Kampfes) */
  leben?: number;
}

/** Private Nachricht an einen Mitspieler (steht am Charakter des Absenders). */
export interface Nachricht {
  id: string;
  zeit: string;
  an: string;
  text: string;
}

/** Hilfe für einen Mitspieler: Vorteil auf seine nächste Probe (steht am Charakter des Helfers). */
export interface Hilfe {
  id: string;
  zeit: string;
  an: string;
  /** Mission:Szene – einmal pro Szene */
  szene: string;
}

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
  /** Selbst verteilte Skillpunkte je Stat */
  punkte?: Partial<Record<StatId, number>>;
  /** Mensch: Stat für den freien +1-Bonus */
  freierBonus?: StatId;
  /** dauerhafte Boni (z. B. Belohnung der Spielleitung) */
  boni?: Partial<Record<StatId, number>>;
  /** temporäre Effekte */
  effekte?: Effekt[];
  /** Protokoll der freien Belohnungen */
  belohnungen?: Belohnung[];
  /** aktuelles Leben; fehlt = voll */
  leben?: number;
  /** Gegenstände: Item-IDs aus data/items.ts oder freier Text (die Grundausstattung der Klasse zählt immer dazu) */
  inventar?: string[];
  /** angelegte Ausrüstung je Platz (Item-ID; '' = bewusst leer); fehlt = Grundausstattung */
  ausruestung?: Partial<Record<'waffe' | 'schild' | 'kopf' | 'brust' | 'beine' | 'schmuck', string>>;
  /** verschenkte oder benutzte Gegenstände (Instanz-Schlüssel aus dem Inventar) */
  abgegeben?: string[];
  /** Geschenke an Mitspieler; das Handy des Empfängers übernimmt sie als Belohnung (keine fremden Dateien schreiben) */
  geschenke?: Geschenk[];
  /** private Nachrichten an Mitspieler (der Empfänger liest sie aus dieser Datei) */
  nachrichten?: Nachricht[];
  /** zuletzt ausgeführter Neustart (Belohnungs-ID) */
  neustart?: string;
  /** IDs der Leben-Belohnungen, die schon aufs Leben angerechnet sind */
  lebenAngerechnet?: string[];
  /** angebotene Hilfen (Vorteil auf die nächste Probe des anderen) */
  hilfen?: Hilfe[];
  /** IDs der Hilfen anderer, die dieser Charakter schon für eine Probe genutzt hat */
  hilfeGenutzt?: string[];
  /** zuletzt außerhalb des Kampfes geheilt (Mission:Szene) – einmal pro Szene */
  geheiltIn?: string;
  /** Würfeln im Kampf: schnell = automatisch (Standard), manuell = selbst auf den Würfel tippen */
  wuerfeln?: 'schnell' | 'manuell';
  /** gewählte Klassen-Skills (IDs aus data/skills.ts), einer pro Levelaufstieg */
  skills?: string[];
  /** IDs der gespielten Missionen (Missionshistorie) */
  missionen: string[];
}

export type WuerfelArt = 'W4' | 'W6' | 'W8' | 'W20' | 'W100';

/** Probe zu einem Wurf: W20 + Stat/2 ≥ Schwierigkeit (KONZEPT Abschnitt 16). */
export interface WurfProbe {
  stat: StatId;
  statWert: number;
  schwierigkeit: number;
}

/** Ein Wurf im Log dnd/missionen/<id>/wuerfe.json. Würfe werden nie geändert, nur angehängt. */
export interface Wurf {
  id: string;
  zeit: string;
  missionId: string;
  /** Charakter-ID oder 'spielleitung' */
  wer: string;
  /** Anzeigename des Würfelnden */
  name: string;
  /** wer tatsächlich getippt hat, wenn die Spielleitung im Testmodus steuert */
  gesteuertVon?: 'spielleitung';
  wuerfel: WuerfelArt;
  /** gewerteter Würfelwert (bei Vorteil/Nachteil der genommene) */
  ergebnis: number;
  /** alle gewürfelten Werte (bei Vorteil/Nachteil zwei) */
  augen?: number[];
  modus?: 'vorteil' | 'nachteil';
  probe?: WurfProbe;
  /** Würfel + Stat/2 */
  gesamt?: number;
  erfolg?: boolean;
  kritisch?: boolean;
  patzer?: boolean;
  /** wofür gewürfelt wurde */
  anlass?: string;
  /** nur Spielleitung, bleibt auf ihrem Gerät */
  verdeckt?: boolean;
  istTest?: boolean;
  /** im Testmodus von Hand festgelegt */
  festgelegt?: boolean;
  /** Geräte-ID */
  geraet?: string;
  /** Antwort auf eine Probe-Anfrage der Spielleitung */
  anfrageId?: string;
}

export interface WuerfelLog {
  format: 'dnd-wuerfe';
  version: 1;
  wuerfe: Wurf[];
}

/** Eintrag in der Erzählung einer Mission (für alle oder geflüstert). */
export interface ErzaehlEintrag {
  id: string;
  zeit: string;
  art: 'szene' | 'text' | 'antwort' | 'belohnung' | 'probe';
  text: string;
  /** Empfänger (Charakter-IDs); leer oder fehlt = alle */
  an?: string[];
  /** bei art 'antwort': auf welchen Aktionswunsch */
  wunschId?: string;
  szeneId?: string;
}

/** Konsequenz bei Misserfolg; ohne Zahlen eine reine Erzählfolge. */
export interface Folge {
  text: string;
  /** Leben, die verloren gehen (positive Zahl) */
  leben?: number;
  /** Stat-Änderung bis nach dem nächsten Kampf */
  stat?: StatId;
  wert?: number;
  /** Punkte Rückstand im nächsten Rennen */
  rueckstand?: number;
}

/** Von der Spielleitung angeforderte Probe. */
export interface ProbeAnfrage {
  id: string;
  zeit: string;
  stat: StatId;
  schwierigkeit: number;
  anlass: string;
  /** Charakter-IDs; leer = alle */
  an: string[];
  /** angekündigte Konsequenzen bei Misserfolg (nur die Spielleitung sieht sie) */
  folgen?: Folge[];
  /** von der Spielleitung geschlossen */
  geschlossen?: true;
}

/** Spielstand einer Mission (dnd/missionen/<id>/spiel.json), schreibt nur die Spielleitung. */
export interface Spielstand extends Basis {
  format: 'dnd-spiel';
  version: 1;
  missionId: string;
  szeneId: string;
  /** freigegebene Szenen in Reihenfolge */
  verlauf: string[];
  erzaehlung: ErzaehlEintrag[];
  anfragen: ProbeAnfrage[];
  /** erledigte Aktionswünsche */
  erledigt: string[];
  /** misslungene Proben („Anfrage:Charakter“), über deren Konsequenz entschieden ist */
  folgenErledigt?: string[];
  /** Entscheidungen der Gruppe (IDs aus den Missionsdaten) */
  merker?: string[];
  /** Beginn dieses Durchgangs; ein neuer Durchgang ersetzt den alten ganz */
  start?: string;
  /** Rückstand im nächsten Rennen je Charakter */
  rueckstand?: Record<string, number>;
  istTest?: boolean;
}

/** Aktionswunsch eines Spielers in der Erkundung (dnd/missionen/<id>/wuensche.json, nur anhängen). */
export interface Aktionswunsch {
  id: string;
  zeit: string;
  missionId: string;
  szeneId?: string;
  wer: string;
  name: string;
  geraet: string;
  art: 'untersuchen' | 'sprechen' | 'benutzen' | 'gehen' | 'frei' | 'nachricht';
  text: string;
  istTest?: boolean;
  gesteuertVon?: 'spielleitung';
}

export interface WunschLog {
  format: 'dnd-wuensche';
  version: 1;
  wuensche: Aktionswunsch[];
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
