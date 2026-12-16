import { normalisiereCharakter } from './backup';
import { istNeuer } from './merge';
import type { Charakter, Geraet } from './typen';

// Abgleich der Charaktere: eine Datei pro Charakter (dnd/charaktere/<id>.json).
// Skalare Felder: neuere Fassung gewinnt. Belohnungen und Effekte: Vereinigung pro Eintrag,
// damit eine Belohnung der Spielleitung und eine Änderung des Spielers sich nicht gegenseitig löschen.

export interface CharakterDatei {
  format: 'dnd-charakter';
  version: 1;
  charakter: Charakter;
}

export function alsDatei(c: Charakter): CharakterDatei {
  return { format: 'dnd-charakter', version: 1, charakter: c };
}

/** Liest eine Charakter-Datei; null bei fremdem oder kaputtem Inhalt. */
export function ausDatei(x: unknown): Charakter | null {
  const d = x as Partial<CharakterDatei> | null;
  if (d?.format !== 'dnd-charakter' || !d.charakter) return null;
  try {
    return normalisiereCharakter(d.charakter);
  } catch {
    return null;
  }
}

function vereinigung<T extends { id: string }>(a: T[] | undefined, b: T[] | undefined, besser: (x: T, y: T) => T): T[] | undefined {
  if (!a?.length && !b?.length) return a ?? b;
  const m = new Map<string, T>();
  for (const x of [...(a ?? []), ...(b ?? [])]) {
    const vorher = m.get(x.id);
    m.set(x.id, vorher ? besser(vorher, x) : x);
  }
  return [...m.values()];
}

/** Zwei Fassungen desselben Charakters zusammenführen. */
export function charakterZusammenfuehren(a: Charakter | null, b: Charakter | null): Charakter | null {
  if (!a) return b;
  if (!b) return a;
  const neuer = istNeuer(b, a) ? b : a;
  return {
    ...neuer,
    belohnungen: vereinigung(a.belohnungen, b.belohnungen, (x) => x),
    effekte: vereinigung(a.effekte, b.effekte, (x, y) => (x.abgelaufen ? x : y.abgelaufen ? y : x)),
  };
}

/** Gleicher Inhalt? (für „nichts zu schreiben“) */
export function gleich(a: Charakter | null, b: Charakter | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Übernimmt Charaktere aus dem Repo in die lokale Liste. Testcharaktere bleiben lokal unberührt.
 * Liefert die neue Liste und die IDs, die sich geändert haben.
 */
export function fernUebernehmen(lokal: Charakter[], fern: Charakter[]): { liste: Charakter[]; geaendert: string[] } {
  const m = new Map(lokal.map((c) => [c.id, c]));
  const geaendert: string[] = [];
  for (const f of fern) {
    if (f.istTest) continue;
    const l = m.get(f.id) ?? null;
    const neu = charakterZusammenfuehren(l, f)!;
    if (!gleich(l, neu)) {
      m.set(f.id, neu);
      geaendert.push(f.id);
    }
  }
  return { liste: [...m.values()], geaendert };
}

/** Wird dieser Charakter vom Gerät hochgeladen? Nur eigene, echte Charaktere. */
export function wirdHochgeladen(c: Charakter, g: Geraet): boolean {
  return !c.istTest && c.besitzer === g.id;
}

/** Eigene Charaktere dieses Geräts (für „alten Charakter weiterspielen“), neueste zuerst. */
export function eigeneCharaktere(liste: Charakter[], g: Geraet): Charakter[] {
  return liste.filter((c) => !c.geloescht && !c.istTest && c.besitzer === g.id).sort((a, b) => b.geaendert.localeCompare(a.geaendert));
}

/** Charaktere anderer Geräte, die man nach einem Handywechsel übernehmen kann. */
export function fremdeCharaktere(liste: Charakter[], g: Geraet): Charakter[] {
  return liste.filter((c) => !c.geloescht && !c.istTest && c.besitzer !== g.id).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
