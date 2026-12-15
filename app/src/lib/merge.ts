import type { Basis, Wurf } from './typen';

// Reine Zusammenführ-Regeln ohne Server (Muster aus Weltreise lib/merge.ts):
// pro Datensatz gewinnt die neuere Änderung, Löschen als Grabstein, Würfe als Vereinigung.

/** Ist `a` neuer als `b`? Bei gleichem Zeitstempel entscheidet geaendertVon, damit alle Geräte gleich entscheiden. */
export function istNeuer(a: Basis, b: Basis): boolean {
  if (a.geaendert !== b.geaendert) return a.geaendert > b.geaendert;
  return a.geaendertVon > b.geaendertVon;
}

/** Die neuere von zwei Fassungen desselben Datensatzes (eine darf fehlen). */
export function neuere<T extends Basis>(a: T | null | undefined, b: T | null | undefined): T | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return istNeuer(b, a) ? b : a;
}

export interface MergeErgebnis<T> {
  liste: T[];
  /** Datensätze, die nur in `fern` vorkamen */
  neu: number;
  /** Datensätze, bei denen die Fassung aus `fern` gewonnen hat */
  geaendert: number;
}

/** Führt zwei Listen nach id zusammen. Reihenfolge: erst die lokale, dann neue aus fern. */
export function zusammenfuehrenNachId<T extends Basis>(lokal: T[], fern: T[]): MergeErgebnis<T> {
  const ergebnis = new Map<string, T>();
  for (const x of lokal) ergebnis.set(x.id, neuere(ergebnis.get(x.id), x)!);
  let neu = 0;
  let geaendert = 0;
  for (const x of fern) {
    const l = ergebnis.get(x.id);
    if (!l) {
      neu++;
      ergebnis.set(x.id, x);
    } else if (istNeuer(x, l)) {
      geaendert++;
      ergebnis.set(x.id, x);
    }
  }
  return { liste: [...ergebnis.values()], neu, geaendert };
}

/** Grabsteine, die älter als `tage` sind, endgültig entfernen. */
export function grabsteineAufraeumen<T extends Basis>(liste: T[], jetzt = new Date(), tage = 60): T[] {
  const grenze = new Date(jetzt.getTime() - tage * 86400000).toISOString();
  return liste.filter((x) => !x.geloescht || x.geaendert > grenze);
}

/** Würfe werden nie geändert, nur angehängt: Vereinigung nach id, sortiert nach Zeit. */
export function wuerfeZusammenfuehren(a: Wurf[], b: Wurf[]): Wurf[] {
  const m = new Map<string, Wurf>();
  for (const w of [...a, ...b]) if (!m.has(w.id)) m.set(w.id, w);
  return [...m.values()].sort((x, y) => x.zeit.localeCompare(y.zeit) || x.id.localeCompare(y.id));
}
