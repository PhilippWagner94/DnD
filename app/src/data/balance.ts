import type { Element, StatId } from '../lib/typen';

// Alle Zahlen des Wertesystems an einer Stelle (docs/KONZEPT.md Abschnitt 16).
// Nach dem ersten Spielabend nur hier Werte ändern.

export const STATS: { id: StatId; name: string; kurz: string; wofuer: string }[] = [
  { id: 'staerke', name: 'Stärke', kurz: 'STÄ', wofuer: 'Nahkampf-Treffer, Tragen' },
  { id: 'geschick', name: 'Geschick', kurz: 'GES', wofuer: 'Bogen, Dolch, Klettern, Rennen' },
  { id: 'intelligenz', name: 'Intelligenz', kurz: 'INT', wofuer: 'Magie, Mana, Wissen, Entdecken' },
  { id: 'glauben', name: 'Glauben', kurz: 'GLA', wofuer: 'Heilung, Segen, Mana' },
  { id: 'charisma', name: 'Charisma', kurz: 'CHA', wofuer: 'Reden, Handeln, Mana der Barden' },
  { id: 'ausdauer', name: 'Ausdauer', kurz: 'AUS', wofuer: 'Leben, Bewegung, Kälte' },
  { id: 'wahrnehmung', name: 'Wahrnehmung', kurz: 'WAH', wofuer: 'Fallen, Hinterhalt, Spuren' },
  { id: 'initiative', name: 'Initiative', kurz: 'INI', wofuer: 'Zugreihenfolge, Reaktion' },
];

export const ELEMENTE: Record<Element, string> = {
  stich: 'Stich',
  schnitt: 'Schnitt',
  schlag: 'Schlag',
  magie: 'Magie',
  wasser: 'Wasser',
  feuer: 'Feuer',
  pflanzen: 'Pflanzen',
  dunkelheit: 'Dunkelheit',
  licht: 'Licht',
  gift: 'Gift',
};

export const BALANCE = {
  /** Grundwert jedes Stats vor Volk, Klasse und Punkten */
  grundwert: 2,
  /** frei verteilbare Punkte bei der Erstellung */
  startpunkte: 10,
  /** höchster Wert eines Stats bei der Erstellung (nach Volk und Klasse) */
  maxStart: 8,
  /** niedrigster Wert eines Stats */
  minWert: 1,
  /** zusätzliche Punkte pro Levelaufstieg */
  punkteProLevel: 3,
  /** EP für den Aufstieg von Level 1 auf 2; jedes weitere Level braucht `epSchritt` mehr */
  epErstesLevel: 100,
  epSchritt: 50,
  /** Leben = Klassenleben + Ausdauer × lebenProAusdauer */
  lebenProAusdauer: 3,
  /** Mana = Klassenmana + max(Intelligenz, Glauben) × manaProStat, Barde: Charisma (nur Klassen mit Mana) */
  manaProStat: 2,
  /** Bewegung = bewegungBasis + Ausdauer / 3 (gerundet) */
  bewegungBasis: 3,
  /** Verteidigung der Spielerfiguren im Kampf = verteidigungBasis + Geschick / 2 (gegnerischer Trefferwurf muss sie erreichen) */
  verteidigungBasis: 8,
  /** Schaden = Waffenwürfel + Stat / schadenStatTeiler − Rüstung, mindestens 1; kritischer Treffer (20) = doppelt */
  schadenStatTeiler: 3,
  /** Wer nach dem Kampf am Boden lag, steht mit so viel Leben wieder auf */
  lebenNachKampfMin: 1,
  /** Schwierigkeiten für Proben: W20 + Stat/2 ≥ Wert */
  schwierigkeit: { leicht: 8, mittel: 12, schwer: 16, extrem: 20 },
};
