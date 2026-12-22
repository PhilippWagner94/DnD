import { GEGNER_WERTE } from '../data/gegner';
import type { GegnerId } from '../data/bilder';
import type { Option, Probe, Szene, Wahl, Wenn } from '../data/missionen/typen';
import type { Spielstand } from './typen';

// Entscheidungen und ihre Folgen (0.13.0): Merker im Spielstand verändern Texte, Gegner und Schwierigkeiten späterer Szenen.

export function wennAktiv(szene: Szene, merker: string[] = []): Wenn[] {
  return (szene.wenn ?? []).filter((w) => merker.includes(w.merker));
}

/** Vorlesetext mit den Zusätzen aus früheren Entscheidungen (für alle sichtbar). */
export function szenenText(szene: Szene, merker: string[] = []): string {
  return [szene.vorlesetext, ...wennAktiv(szene, merker).filter((w) => !w.nurSL).map((w) => w.text)].join('\n\n');
}

/** Schwierigkeit nach früheren Entscheidungen (zwischen 8 und 20) mit Begründung. */
export function probeSchwierigkeit(p: Probe, merker: string[] = []): { wert: number; gruende: string[] } {
  const l = (p.leichter ?? []).filter((x) => merker.includes(x.merker));
  if (!l.length) return { wert: p.schwierigkeit, gruende: [] };
  return {
    wert: Math.min(20, Math.max(8, p.schwierigkeit - l.reduce((n, x) => n + x.um, 0))),
    gruende: l.map((x) => `${x.weil} (${x.um > 0 ? '−' : '+'}${Math.abs(x.um)})`),
  };
}

export interface KampfGruppe {
  gegner: GegnerId;
  anzahl: number;
  /** Startleben je Gegner */
  leben: number;
}

/** Gegner der Szene für diese Spielerzahl, verändert durch frühere Entscheidungen. */
export function kampfGruppen(szene: Szene, merker: string[], spieler: number): KampfGruppe[] {
  const aktiv = wennAktiv(szene, merker);
  const prozent = aktiv.reduce((n, w) => n + (w.gegnerLeben ?? 0), 0);
  const plus = new Map<GegnerId, number>();
  for (const w of aktiv) for (const g of w.gegner ?? []) plus.set(g.gegner, (plus.get(g.gegner) ?? 0) + g.plus);
  const gruppen = (szene.gegner ?? []).map((g) => {
    const mehr = spieler >= 5 ? (g.mehrAb?.[1] ?? 0) : spieler === 4 ? (g.mehrAb?.[0] ?? 0) : 0;
    const anzahl = Math.max(1, g.anzahl + mehr + (plus.get(g.gegner) ?? 0));
    plus.delete(g.gegner);
    return { gegner: g.gegner, anzahl, zuschlag: (g.lebenProSpieler ?? 0) * Math.max(0, spieler - 3) };
  });
  for (const [gegner, anzahl] of plus) if (anzahl > 0) gruppen.push({ gegner, anzahl, zuschlag: 0 });
  return gruppen.map(({ gegner, anzahl, zuschlag }) => ({
    gegner,
    anzahl,
    leben: Math.max(1, Math.round(GEGNER_WERTE[gegner].leben * (1 + zuschlag / 100) * (1 + prozent / 100))),
  }));
}

export function merkerSetzen(s: Spielstand, merker: string, von: string, jetzt = new Date()): Spielstand {
  if (s.merker?.includes(merker)) return s;
  return { ...s, merker: [...(s.merker ?? []), merker], geaendert: jetzt.toISOString(), geaendertVon: von };
}

export function gewaehlteOption(optionen: Option[], merker: string[] = []): Option | undefined {
  return optionen.find((o) => merker.includes(o.merker));
}

/** Passt dieser Weg zu den bisherigen Entscheidungen? */
export function wahlPasst(w: Wahl | undefined, merker: string[] = []): boolean {
  return !w?.nur || merker.includes(w.nur);
}
