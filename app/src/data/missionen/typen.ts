import type { SpezialVorgabe } from '../../lib/spezial';
import type { GebietArt } from '../../lib/gebiet';
import type { Folge, StatId } from '../../lib/typen';
import type { GegnerId } from '../bilder';

// Datenformat einer Mission (Szenenbaum). Spiellogik folgt ab Phase 4; hier nur die Struktur.

export type SzenenTyp = 'erkundung' | 'kampf' | 'raetsel' | 'rennen' | 'gespraech' | 'ereignis';

export const SZENEN_TYPEN: Record<SzenenTyp, { name: string; symbol: string }> = {
  erkundung: { name: 'Erkundung', symbol: '🧭' },
  kampf: { name: 'Kampf', symbol: '⚔️' },
  raetsel: { name: 'Rätsel', symbol: '🧩' },
  rennen: { name: 'Rennen', symbol: '🏁' },
  gespraech: { name: 'Gespräch', symbol: '💬' },
  ereignis: { name: 'Ereignis', symbol: '⚡' },
};

/** Probe nach dem Wertesystem aus KONZEPT Abschnitt 16: W20 + Stat/2 ≥ Schwierigkeit (leicht 8, mittel 12, schwer 16, extrem 20). */
export interface Probe {
  stat: StatId;
  schwierigkeit: number;
  wofuer: string;
  erfolg: string;
  misserfolg: string;
  /** Konsequenz, die der Misserfolg-Text ankündigt; die Spielleitung wendet sie mit einem Tipp an */
  folgen?: Folge[];
  /** Schwierigkeit ändert sich durch frühere Entscheidungen (um > 0 = leichter) */
  leichter?: { merker: string; um: number; weil: string }[];
}

export interface GegnerGruppe {
  gegner: GegnerId;
  anzahl: number;
  /** zusätzliche Gegner ab 4 und ab 5 Spielern (Gesamtzahl der zusätzlichen) */
  mehrAb?: [number, number];
  /** mehr Leben in Prozent für jeden Spieler über 3 */
  lebenProSpieler?: number;
  hinweis?: string;
}

export interface Belohnung {
  ep?: number;
  gegenstaende?: string[];
  text?: string;
}

export interface Wahl {
  text: string;
  ziel: string;
  /** was dann passiert (nur Spielleitung) */
  vorschau?: string;
  /** wird beim Weitergehen gesetzt */
  merker?: string;
  /** passt nur, wenn dieser Merker gesetzt ist */
  nur?: string;
}

/** Entscheidung innerhalb einer Szene: Die Spielleitung tippt an, was die Gruppe tut. */
export interface Entscheidung {
  id: string;
  frage: string;
  optionen: Option[];
}

export interface Option {
  /** eindeutig in der Mission; spätere Szenen reagieren darauf */
  merker: string;
  text: string;
  /** wird allen erzählt */
  ergebnis: string;
  /** Kurzfassung der Folgen (nur Spielleitung) */
  vorschau: string;
  /** Wirkung für jede Figur */
  ep?: number;
  heilen?: number;
  gegenstaende?: string[];
  folgen?: Folge[];
}

/** Was sich in dieser Szene ändert, wenn die Gruppe früher so entschieden hat. */
export interface Wenn {
  merker: string;
  /** für alle, außer mit nurSL */
  text: string;
  nurSL?: true;
  /** Gegner dazu oder weg */
  gegner?: { gegner: GegnerId; plus: number }[];
  /** Startleben aller Gegner in Prozent, z. B. −20 */
  gegnerLeben?: number;
  /** kann die Spielleitung hier vergeben */
  gegenstaende?: string[];
}

export interface Szene {
  id: string;
  titel: string;
  typ: SzenenTyp;
  /** Text zum Vorlesen für alle */
  vorlesetext: string;
  /** mögliche nächste Szenen; leer = Ende der Mission */
  folgeszenen: string[];
  /** Verzweigung, aus der die Gruppe wählt (Ziele müssen in folgeszenen stehen) */
  wahl?: Wahl[];
  gegner?: GegnerGruppe[];
  proben?: Probe[];
  /** Sonderregeln (Rennen, Kälte …) */
  regeln?: string[];
  belohnung?: Belohnung;
  entscheidungen?: Entscheidung[];
  wenn?: Wenn[];
  /** Kampf verloren: So geht es weiter (nur Spielleitung) */
  niederlage?: string;
  /** nur für die Spielleitung */
  geheim?: string;
  /** Spezialfeld (Rennen, Labyrinth, Rätsel), das die Spielleitung in dieser Szene starten kann */
  spezial?: SpezialVorgabe;
  /** Gebietskarte für die Erkundung; ohne Angabe aus dem Text geraten */
  gebiet?: GebietArt;
  /** Szenenbild statt Gebietskarte: Dateiname in public/karten ohne Endung, mehrere Szenen dürfen dasselbe nutzen */
  bild?: string;
  /** Aussehen der Karte; ohne Angabe aus dem Text geraten */
  boden?: 'planken' | 'stein' | 'schnee' | 'gras' | 'sand' | 'erde';
}

export interface Mission {
  id: string;
  version: number;
  nummer: number;
  titel: string;
  untertitel: string;
  beschreibung: string;
  spieler: { min: number; max: number };
  startSzene: string;
  /** Tutorial: zählt nicht zur Kampagne */
  tutorial?: true;
  /** beim Start bietet das Pult an, alle Charaktere auf Level 1 zurückzusetzen */
  neustart?: true;
  szenen: Szene[];
}
