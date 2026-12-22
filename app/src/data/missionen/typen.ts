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
}

export interface GegnerGruppe {
  gegner: GegnerId;
  anzahl: number;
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
  /** nur für die Spielleitung */
  geheim?: string;
  /** Spezialfeld (Rennen, Labyrinth, Rätsel), das die Spielleitung in dieser Szene starten kann */
  spezial?: SpezialVorgabe;
  /** Gebietskarte für die Erkundung; ohne Angabe aus dem Text geraten */
  gebiet?: GebietArt;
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
  szenen: Szene[];
}
