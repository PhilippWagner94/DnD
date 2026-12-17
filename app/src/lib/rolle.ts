import type { AktiveRolle, Charakter, Geraet } from './typen';

// Regeln für Rolle, Testmodus und „wer darf wen steuern“ (docs/KONZEPT.md Abschnitte 2 und 24).
// Grundsatz: Im echten Spiel steuert jedes Gerät nur die eigene Figur. Nur im Testmodus darf die
// Spielleitung andere Figuren übernehmen (Testspieler oder echte Spieler, z. B. bei Verbindungsproblemen).

export class RollenFehler extends Error {}

export const SPIELLEITUNG: AktiveRolle = { art: 'spielleitung' };

/** Anzahl der Dummy-Testspieler in Phase 1. */
export const ANZAHL_TESTSPIELER = 3;

export function neuesGeraet(id: string, name = ''): Geraet {
  return { id, name, aktiveRolle: { art: 'spieler' }, testmodus: false };
}

/** Rolle auf dem Startbildschirm wählen (oder später wechseln). Wechsel setzt den Testmodus zurück. */
export function rolleWaehlen(g: Geraet, rolle: 'spielleitung' | 'spieler'): Geraet {
  if (rolle === 'spielleitung') return { ...g, rolle, aktiveRolle: SPIELLEITUNG, testmodus: false };
  return { ...g, rolle, aktiveRolle: { art: 'spieler', id: g.spielerId }, testmodus: false };
}

/** Zurück zum Startbildschirm (Rolle vergessen). PIN und eigener Charakter bleiben. */
export function rolleZuruecksetzen(g: Geraet): Geraet {
  return { ...g, rolle: undefined, aktiveRolle: { art: 'spieler', id: g.spielerId }, testmodus: false };
}

/** Testmodus an/aus. Nur die Spielleitung darf ihn einschalten; beim Ausschalten zurück zur Spielleiter-Sicht. */
export function setzeTestmodus(g: Geraet, an: boolean): Geraet {
  if (an && g.rolle !== 'spielleitung') throw new RollenFehler('Nur die Spielleitung kann den Testmodus einschalten.');
  if (!an) return { ...g, testmodus: false, aktiveRolle: g.rolle === 'spielleitung' ? SPIELLEITUNG : g.aktiveRolle };
  return { ...g, testmodus: true };
}

/** Darf dieses Gerät die Figur steuern (Würfe, Züge, Charakterblatt ändern)? */
export function darfSteuern(g: Geraet, c: Charakter): boolean {
  if (c.geloescht || c.belohnungen?.some((b) => b.art === 'loeschung')) return false;
  if (g.rolle === 'spieler') return !c.istTest && c.id === g.spielerId;
  if (g.rolle === 'spielleitung') return g.testmodus;
  return false;
}

export interface RollenOption {
  rolle: AktiveRolle;
  label: string;
  istTest?: boolean;
}

/** Auswahl für die Umschalter-Leiste in der Kopfzeile („Du spielst als …“). */
export function rollenOptionen(g: Geraet, charaktere: Charakter[]): RollenOption[] {
  if (g.rolle !== 'spielleitung' || !g.testmodus) return [];
  const figuren = charaktere
    .filter((c) => darfSteuern(g, c))
    .sort((a, b) => Number(b.istTest) - Number(a.istTest) || a.name.localeCompare(b.name, 'de'));
  return [
    { rolle: SPIELLEITUNG, label: 'Spielleitung' },
    ...figuren.map((c) => ({ rolle: { art: 'spieler' as const, id: c.id }, label: c.name, istTest: c.istTest })),
  ];
}

export function gleicheRolle(a: AktiveRolle, b: AktiveRolle): boolean {
  if (a.art !== b.art) return false;
  return a.art === 'spielleitung' || a.id === (b as { id?: string }).id;
}

/** Aktive Rolle wechseln; wirft, wenn das nicht erlaubt ist. */
export function wechsleAktiveRolle(g: Geraet, ziel: AktiveRolle, charaktere: Charakter[]): Geraet {
  if (ziel.art === 'spielleitung') {
    if (g.rolle !== 'spielleitung') throw new RollenFehler('Dieses Gerät ist nicht die Spielleitung.');
    return { ...g, aktiveRolle: SPIELLEITUNG };
  }
  if (g.rolle === 'spieler') {
    if (ziel.id && ziel.id !== g.spielerId) throw new RollenFehler('Spieler können nur die eigene Figur steuern.');
    return { ...g, aktiveRolle: ziel };
  }
  if (!g.testmodus) throw new RollenFehler('Andere Figuren steuern geht nur im Testmodus.');
  const c = charaktere.find((x) => x.id === ziel.id);
  if (!c || !darfSteuern(g, c)) throw new RollenFehler('Diese Figur kann nicht gesteuert werden.');
  return { ...g, aktiveRolle: ziel };
}

/** Steuert die Spielleitung gerade eine fremde Figur? (für den Zusatz „gesteuert von Spielleitung“) */
export function steuertFremd(g: Geraet): boolean {
  return g.rolle === 'spielleitung' && g.aktiveRolle.art === 'spieler';
}

/** Name der aktiven Rolle für die Kopfzeile. */
export function rollenName(g: Geraet, charaktere: Charakter[]): string {
  if (g.aktiveRolle.art === 'spielleitung') return 'Spielleitung';
  const id = g.aktiveRolle.id;
  return charaktere.find((c) => c.id === id)?.name ?? 'Spieler';
}

/** Legt fehlende Dummy-Testspieler „Testspieler 1–3“ an. Gibt die vollständige Liste zurück. */
export function testspielerErgaenzen(charaktere: Charakter[], geraetId: string, jetzt = new Date()): Charakter[] {
  const neu: Charakter[] = [];
  for (let i = 1; i <= ANZAHL_TESTSPIELER; i++) {
    const id = `test-${geraetId}-${i}`;
    if (charaktere.some((c) => c.id === id && !c.geloescht)) continue;
    neu.push({
      id,
      geaendert: jetzt.toISOString(),
      geaendertVon: geraetId,
      name: `Testspieler ${i}`,
      istTest: true,
      gesteuertVon: 'spielleitung',
      besitzer: geraetId,
      level: 1,
      ep: 0,
      missionen: [],
    });
  }
  if (!neu.length) return charaktere;
  return [...charaktere.filter((c) => !neu.some((n) => n.id === c.id)), ...neu];
}

/** Entfernt alle Testcharaktere; steht die aktive Rolle auf einem davon, zurück zur Spielleitung. */
export function testdatenLoeschen(charaktere: Charakter[], g: Geraet): { charaktere: Charakter[]; geraet: Geraet } {
  const test = new Set(charaktere.filter((c) => c.istTest).map((c) => c.id));
  const aktivTest = g.aktiveRolle.art === 'spieler' && g.aktiveRolle.id !== undefined && test.has(g.aktiveRolle.id);
  return {
    charaktere: charaktere.filter((c) => !c.istTest),
    geraet: aktivTest ? { ...g, aktiveRolle: SPIELLEITUNG } : g,
  };
}

/** Was in Gruppen-Listen angezeigt wird: Testcharaktere nur bei aktivem Testmodus. */
export function sichtbareCharaktere(charaktere: Charakter[], testmodus: boolean): Charakter[] {
  return charaktere.filter((c) => !c.geloescht && !c.belohnungen?.some((b) => b.art === 'loeschung') && (testmodus || !c.istTest));
}
