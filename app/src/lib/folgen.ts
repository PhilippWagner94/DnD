import { STATS } from '../data/balance';
import { anfrageErgebnisse } from './spielstand';
import type { Folge, ProbeAnfrage, Spielstand, Wurf } from './typen';

// Konsequenzen: Aus misslungenen Proben werden Vorschläge für die Spielleitung, die sie mit einem Tipp anwendet.

/** Spielwirkung als Text, z. B. „−5 Leben · 10 Punkte Rückstand im nächsten Rennen“; leer = nur Erzählung. */
export function folgeWirkung(f: Folge): string {
  return [
    f.leben ? `−${f.leben} Leben` : '',
    f.stat && f.wert ? `${f.wert > 0 ? '+' : '−'}${Math.abs(f.wert)} ${STATS.find((s) => s.id === f.stat)?.name} bis nach dem nächsten Kampf` : '',
    f.rueckstand ? `${f.rueckstand} Punkte Rückstand im nächsten Rennen` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export interface OffeneFolge {
  schluessel: string;
  anfrage: ProbeAnfrage;
  wurf: Wurf;
}

/**
 * Misslungene Proben, über deren Konsequenz die Spielleitung noch nicht entschieden hat. Angekündigte Folgen bleiben auch nach
 * einem Szenenwechsel offen (dabei werden Proben geschlossen); ohne Ankündigung zählt nur eine offene Probe.
 */
export function offeneFolgen(s: Spielstand, wuerfe: Wurf[]): OffeneFolge[] {
  const erledigt = new Set(s.folgenErledigt ?? []);
  return s.anfragen
    .filter((a) => !a.geschlossen || a.folgen?.length)
    .flatMap((a) => anfrageErgebnisse(a, wuerfe).map((wurf) => ({ schluessel: `${a.id}:${wurf.wer}`, anfrage: a, wurf })))
    .filter((f) => f.wurf.erfolg === false && !erledigt.has(f.schluessel));
}

export function folgeErledigen(s: Spielstand, schluessel: string, von: string, jetzt = new Date()): Spielstand {
  if (s.folgenErledigt?.includes(schluessel)) return s;
  return { ...s, folgenErledigt: [...(s.folgenErledigt ?? []), schluessel], geaendert: jetzt.toISOString(), geaendertVon: von };
}

/** Rückstand für das nächste Rennen merken (mehrere Folgen zählen zusammen). */
export function rueckstandMerken(s: Spielstand, ids: string[], punkte: number, von: string, jetzt = new Date()): Spielstand {
  const r = { ...(s.rueckstand ?? {}) };
  for (const id of ids) r[id] = (r[id] ?? 0) + punkte;
  return { ...s, rueckstand: r, geaendert: jetzt.toISOString(), geaendertVon: von };
}

/** Beim Start des Rennens verbraucht. */
export function rueckstandLoeschen(s: Spielstand, von: string, jetzt = new Date()): Spielstand {
  if (!s.rueckstand || !Object.keys(s.rueckstand).length) return s;
  return { ...s, rueckstand: {}, geaendert: jetzt.toISOString(), geaendertVon: von };
}
