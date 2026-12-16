import type { Limit } from './githubSync';

// Abfrage-Takt „fast live“ (docs/KONZEPT.md Abschnitt 13): im Spiel alle paar Sekunden, sonst seltener,
// im Hintergrund gar nicht. Das GitHub-Limit (5000 Anfragen pro Stunde und Token) wird berücksichtigt.

export const TAKT = {
  /** Abstand während einer laufenden Mission */
  imSpielMs: 4_000,
  /** Abstand außerhalb des Spiels (Missionsauswahl, Einstellungen) */
  sonstMs: 20_000,
  /** unter diesem Rest wird langsamer abgefragt */
  knappAb: 500,
  /** unter diesem Rest wird bis zum Zurücksetzen pausiert */
  pauseAb: 50,
};

export interface TaktLage {
  imSpiel: boolean;
  /** App im Vordergrund? */
  sichtbar: boolean;
  limit?: Limit;
  /** nach einem Limit-Fehler: nicht vor diesem Zeitpunkt (ms) */
  gesperrtBis?: number;
  jetzt: number;
}

/** Abstand bis zur nächsten Abfrage in ms; null = pausieren (App im Hintergrund). */
export function naechsteAbfrage(l: TaktLage): number | null {
  if (!l.sichtbar) return null;
  if (l.gesperrtBis && l.gesperrtBis > l.jetzt) return l.gesperrtBis - l.jetzt;
  const basis = l.imSpiel ? TAKT.imSpielMs : TAKT.sonstMs;
  if (!l.limit || l.limit.reset <= l.jetzt) return basis;
  if (l.limit.rest < TAKT.pauseAb) return Math.max(basis, l.limit.reset - l.jetzt);
  if (l.limit.rest < TAKT.knappAb) {
    // Rest gleichmäßig auf die Zeit bis zum Zurücksetzen verteilen (alle Geräte teilen sich den Token)
    const gleichmaessig = Math.ceil((l.limit.reset - l.jetzt) / l.limit.rest) * 4;
    return Math.max(basis * 3, gleichmaessig);
  }
  return basis;
}

/** Hinweistext zum Limit für die Oberfläche, sonst undefined. */
export function limitHinweis(limit: Limit | undefined, jetzt: number): string | undefined {
  if (!limit || limit.reset <= jetzt || limit.rest >= TAKT.knappAb) return undefined;
  const min = Math.ceil((limit.reset - jetzt) / 60_000);
  if (limit.rest < TAKT.pauseAb) return `GitHub-Abfragelimit fast erreicht. Abgleich pausiert ca. ${min} Min.`;
  return `GitHub-Abfragelimit wird knapp (${limit.rest} übrig). Abgleich läuft langsamer, noch ca. ${min} Min.`;
}

/**
 * Vergleicht die Einträge des Ordners dnd/ mit dem letzten Stand. Liefert die Namen, die sich geändert haben
 * (neu, anders oder verschwunden), und den neuen Stand. So reicht pro Takt eine bedingte Abfrage: Nur wenn sich
 * etwas geändert hat, werden die betroffenen Dateien gelesen.
 */
export function geaenderteEintraege(alt: ReadonlyMap<string, string>, neu: { name: string; sha: string }[]): { geaendert: Set<string>; stand: Map<string, string> } {
  const stand = new Map(neu.map((e) => [e.name, e.sha]));
  const geaendert = new Set<string>();
  for (const [name, sha] of stand) if (alt.get(name) !== sha) geaendert.add(name);
  for (const name of alt.keys()) if (!stand.has(name)) geaendert.add(name);
  return { geaendert, stand };
}
