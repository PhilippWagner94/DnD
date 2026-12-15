import { SUDEKI } from './sudeki';
import type { Mission, Szene } from './typen';

/** Alle eingebauten Missionen, in Spielreihenfolge. Neue Missionen hier eintragen. */
export const MISSIONEN: Mission[] = [SUDEKI];

export function missionNachId(id: string | undefined): Mission | undefined {
  return MISSIONEN.find((m) => m.id === id);
}

export function szeneNachId(m: Mission, id: string): Szene | undefined {
  return m.szenen.find((s) => s.id === id);
}

/** Szenen in Lesereihenfolge (Breitensuche ab der Startszene). */
export function szenenReihenfolge(m: Mission): Szene[] {
  const gesehen = new Set<string>();
  const warteschlange = [m.startSzene];
  const ergebnis: Szene[] = [];
  while (warteschlange.length) {
    const id = warteschlange.shift()!;
    if (gesehen.has(id)) continue;
    gesehen.add(id);
    const s = szeneNachId(m, id);
    if (!s) continue;
    ergebnis.push(s);
    warteschlange.push(...s.folgeszenen);
  }
  return ergebnis;
}

/** Prüft den Szenenbaum und liefert eine Liste von Fehlern (leer = in Ordnung). */
export function pruefeMission(m: Mission, gegnerIds: string[]): string[] {
  const fehler: string[] = [];
  const ids = new Set<string>();
  for (const s of m.szenen) {
    if (ids.has(s.id)) fehler.push(`Szene ${s.id} doppelt`);
    ids.add(s.id);
  }
  if (!ids.has(m.startSzene)) fehler.push(`Startszene ${m.startSzene} fehlt`);
  for (const s of m.szenen) {
    if (!s.titel.trim() || !s.vorlesetext.trim()) fehler.push(`${s.id}: Titel oder Vorlesetext leer`);
    for (const f of s.folgeszenen) if (!ids.has(f)) fehler.push(`${s.id}: Folgeszene ${f} fehlt`);
    for (const w of s.wahl ?? []) if (!s.folgeszenen.includes(w.ziel)) fehler.push(`${s.id}: Wahl-Ziel ${w.ziel} nicht in folgeszenen`);
    if (s.folgeszenen.length > 1 && !s.wahl) fehler.push(`${s.id}: Verzweigung ohne Wahl`);
    for (const g of s.gegner ?? []) {
      if (!gegnerIds.includes(g.gegner)) fehler.push(`${s.id}: Gegner ${g.gegner} ohne Bild`);
      if (g.anzahl < 1) fehler.push(`${s.id}: Gegneranzahl < 1`);
    }
    if (s.typ === 'kampf' && !s.gegner?.length) fehler.push(`${s.id}: Kampf ohne Gegner`);
  }
  const erreichbar = new Set(szenenReihenfolge(m).map((s) => s.id));
  for (const id of ids) if (!erreichbar.has(id)) fehler.push(`Szene ${id} ist nicht erreichbar`);
  if (!m.szenen.some((s) => s.folgeszenen.length === 0)) fehler.push('Keine Endszene');
  return fehler;
}
