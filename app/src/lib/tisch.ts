import type { Geraet } from './typen';

// dnd/tisch.json: der gemeinsame „Spieltisch“. Schreibt nur die Spielleitung.
// Enthält, wer Spielleitung ist und welche Mission gewählt wurde. Spieler lesen nur.

export interface Tisch {
  format: 'dnd-tisch';
  version: 1;
  spielleitung?: { geraetId: string; name: string; seit: string };
  /** gewählte Mission; fehlt = Spieler warten auf die Spielleitung */
  missionId?: string;
  istTest?: boolean;
  /** WLAN-Modus: dieses Gerät (die Spielleitung) ist Host, alle anderen verbinden sich direkt mit ihm */
  lan?: { hostId: string; seit: string };
  geaendert: string;
}

export type SpielleitungStatus = { art: 'frei' } | { art: 'ich' } | { art: 'andere'; name: string; seit: string };

export function spielleitungStatus(tisch: Tisch | null | undefined, geraetId: string): SpielleitungStatus {
  const sl = tisch?.spielleitung;
  if (!sl) return { art: 'frei' };
  if (sl.geraetId === geraetId) return { art: 'ich' };
  return { art: 'andere', name: sl.name || 'ein anderes Gerät', seit: sl.seit };
}

function leer(jetzt: Date): Tisch {
  return { format: 'dnd-tisch', version: 1, geaendert: jetzt.toISOString() };
}

/** Dieses Gerät als Spielleitung eintragen. Gibt null zurück, wenn es das schon ist (nichts zu schreiben). */
export function spielleitungEintragen(alt: Tisch | null, g: Pick<Geraet, 'id' | 'name'>, jetzt = new Date()): Tisch | null {
  if (alt?.spielleitung?.geraetId === g.id && alt.spielleitung.name === g.name) return null;
  const basis = alt?.format === 'dnd-tisch' ? alt : leer(jetzt);
  return { ...basis, spielleitung: { geraetId: g.id, name: g.name, seit: jetzt.toISOString() }, geaendert: jetzt.toISOString() };
}

/** Spielleitung freigeben (z. B. beim Rollenwechsel). Nur das eingetragene Gerät darf das. */
export function spielleitungFreigeben(alt: Tisch | null, geraetId: string, jetzt = new Date()): Tisch | null {
  if (!alt?.spielleitung || alt.spielleitung.geraetId !== geraetId) return null;
  const { spielleitung: _weg, ...rest } = alt;
  return { ...rest, geaendert: jetzt.toISOString() };
}

/**
 * Mission für alle setzen. Nur die eingetragene Spielleitung darf schreiben;
 * ist niemand eingetragen, trägt sich dieses Gerät dabei ein.
 */
export function missionSetzen(
  alt: Tisch | null,
  g: Pick<Geraet, 'id' | 'name' | 'testmodus'>,
  missionId: string | undefined,
  jetzt = new Date(),
): Tisch | null {
  if (spielleitungStatus(alt, g.id).art === 'andere') return null;
  const basis = alt?.format === 'dnd-tisch' ? alt : leer(jetzt);
  const sl = basis.spielleitung?.geraetId === g.id ? basis.spielleitung : { geraetId: g.id, name: g.name, seit: jetzt.toISOString() };
  const istTest = g.testmodus || undefined;
  if (alt && alt.spielleitung === sl && alt.missionId === missionId && alt.istTest === istTest) return null;
  return { ...basis, spielleitung: sl, missionId, istTest, geaendert: jetzt.toISOString() };
}

export function istTisch(x: unknown): x is Tisch {
  return !!x && typeof x === 'object' && (x as Tisch).format === 'dnd-tisch';
}

/** WLAN-Modus an- oder ausschalten (nur die eingetragene Spielleitung). null = nichts zu schreiben. */
export function lanSetzen(alt: Tisch | null, geraetId: string, an: boolean, jetzt = new Date()): Tisch | null {
  if (!alt || alt.spielleitung?.geraetId !== geraetId) return null;
  if (an && alt.lan?.hostId === geraetId) return null;
  if (!an && !alt.lan) return null;
  const { lan: _weg, ...rest } = alt;
  return an ? { ...rest, lan: { hostId: geraetId, seit: jetzt.toISOString() }, geaendert: jetzt.toISOString() } : { ...rest, geaendert: jetzt.toISOString() };
}
