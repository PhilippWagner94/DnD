import type { Charakter, StatId, WuerfelArt } from './typen';
import { gesamtWerte } from './werte';
import { zufallAus } from './kampf';

// Spezialfelder (KONZEPT Abschnitt 7): Rennen, Labyrinth, Rätsel.
// Die Ereignisse liegen im selben Log wie der Kampf (dnd/missionen/<id>/kampf.json, Arten „sp…“),
// damit Abgleich, WLAN und Offline-Warteschlange nichts Neues brauchen. Der Stand wird wie beim Kampf berechnet.

export type SpezialTyp = 'rennen' | 'labyrinth' | 'raetsel';

export const SPEZIAL_NAME: Record<SpezialTyp, { name: string; symbol: string }> = {
  rennen: { name: 'Rennen', symbol: '🏁' },
  labyrinth: { name: 'Labyrinth', symbol: '🌀' },
  raetsel: { name: 'Rätsel', symbol: '🔐' },
};

export interface RennFigur {
  id: string;
  name: string;
  statWert: number;
  boostWert: number;
  istTest?: boolean;
}

export interface Verfolger {
  name: string;
  /** ab dieser Runde schwimmen/laufen sie mit */
  ab: number;
  /** Bonus auf den W20 je Runde */
  bonus: number;
  /** Schaden für Eingeholte */
  schaden: WuerfelArt;
}

export type SpezialAufbau =
  | { typ: 'rennen'; ziel: number; stat: StatId; boostStat: StatId; figuren: RennFigur[]; verfolger?: Verfolger; was: string }
  | { typ: 'labyrinth'; seed: number; breite: number; hoehe: number }
  | { typ: 'raetsel'; code: string[]; zeichen: string[]; versuche: number; figuren: { id: string; name: string }[]; frage: string };

/** Vorgabe in einer Szene (Mission-Daten); fehlende Werte füllt `spezialAufbauen`. */
export type SpezialVorgabe =
  | { typ: 'rennen'; ziel?: number; stat?: StatId; boostStat?: StatId; verfolger?: Partial<Verfolger> & { name: string }; was?: string }
  | { typ: 'labyrinth'; breite?: number; hoehe?: number }
  | { typ: 'raetsel'; zeichen?: string[]; versuche?: number; frage?: string };

export const RAETSEL_ZEICHEN = ['❄️', '🔥', '🌙', '☀️', '🐟', '⚔️'];

/** Aufbau beim Start (Spielleitung): Werte der Figuren und Zufall werden festgeschrieben, damit alle dasselbe sehen. */
export function spezialAufbauen(v: SpezialVorgabe, figuren: Charakter[], zufall: () => number): SpezialAufbau {
  if (v.typ === 'rennen') {
    const stat = v.stat ?? 'geschick';
    const boostStat = v.boostStat ?? 'ausdauer';
    return {
      typ: 'rennen',
      ziel: v.ziel ?? 100,
      stat,
      boostStat,
      was: v.was ?? 'Laufen',
      figuren: figuren.map((c) => {
        const w = gesamtWerte(c);
        return { id: c.id, name: c.name, statWert: w[stat], boostWert: w[boostStat], istTest: c.istTest || undefined };
      }),
      verfolger: v.verfolger ? { ab: 2, bonus: 4, schaden: 'W6', ...v.verfolger } : undefined,
    };
  }
  if (v.typ === 'labyrinth') return { typ: 'labyrinth', seed: Math.floor(zufall() * 1e9), breite: v.breite ?? 6, hoehe: v.hoehe ?? 8 };
  const zeichen = v.zeichen ?? RAETSEL_ZEICHEN;
  const laenge = Math.min(4, Math.max(3, figuren.length));
  return {
    typ: 'raetsel',
    zeichen,
    code: Array.from({ length: laenge }, () => zeichen[Math.floor(zufall() * zeichen.length)]),
    versuche: v.versuche ?? 3,
    figuren: figuren.map((c) => ({ id: c.id, name: c.name })),
    frage: v.frage ?? 'Ein Schloss mit Zeichen. Jeder von euch kennt nur einen Teil der Lösung.',
  };
}

// ---------- Ereignisse ----------

export type SpezialEingabeArt =
  | { art: 'spStart'; titel: string; aufbau: SpezialAufbau; istTest?: boolean }
  | { art: 'spRennen'; wer: string; wurf: number; boost?: number }
  | { art: 'spVerfolger'; wurf: number; schaden: number }
  | { art: 'spSchritt'; x: number; y: number }
  | { art: 'spHinweis' }
  | { art: 'spEingabe'; wer?: string; code: string[] }
  | { art: 'spEnde'; ergebnis: 'geschafft' | 'gescheitert' | 'abgebrochen' };

export interface SpezialEreignisBasis {
  id: string;
  zeit: string;
  von: string;
  kampfId: string;
}
export type SpezialEreignis = SpezialEreignisBasis & SpezialEingabeArt;

// ---------- Stand ----------

export interface RennStand {
  runde: number;
  punkte: Record<string, number>;
  /** schon gewürfelt in dieser Runde */
  gezogen: string[];
  boostGenutzt: string[];
  imZiel: string[];
  /** Platzierung (Reihenfolge des Ankommens) */
  platz: string[];
  verfolger: number;
  schaden: Record<string, number>;
}

export interface LabyrinthStand {
  karte: Labyrinth;
  x: number;
  y: number;
  besucht: string[];
  sackgassen: number;
  hinweis: boolean;
}

export interface RaetselStand {
  versuche: { code: string[]; richtig: number; wer?: string }[];
}

export interface SpezialStand {
  id: string;
  titel: string;
  aufbau: SpezialAufbau;
  start: string;
  istTest?: boolean;
  verlauf: string[];
  geschafft: boolean;
  gescheitert: boolean;
  ende?: 'geschafft' | 'gescheitert' | 'abgebrochen';
  rennen?: RennStand;
  labyrinth?: LabyrinthStand;
  raetsel?: RaetselStand;
}

type Ereignis = { id: string; zeit: string; kampfId: string; art: string };

export function istSpezial(e: { art: string }): e is SpezialEreignis {
  return e.art.startsWith('sp');
}

/** Rennpunkte eines Wurfs: W20 + Stat/2, Boost: + W6 + Boost-Stat. */
export function rennPunkte(f: RennFigur, wurf: number, boost?: number): number {
  return wurf + Math.floor(f.statWert / 2) + (boost !== undefined ? boost + f.boostWert : 0);
}

export function spezialAuswerten(alle: Ereignis[]): SpezialStand | null {
  const liste = [...alle].filter(istSpezial).sort((a, b) => a.zeit.localeCompare(b.zeit) || a.id.localeCompare(b.id)) as SpezialEreignis[];
  const start = [...liste].reverse().find((e) => e.art === 'spStart');
  if (!start || start.art !== 'spStart') return null;
  const a = start.aufbau;
  const s: SpezialStand = {
    id: start.kampfId,
    titel: start.titel,
    aufbau: a,
    start: start.zeit,
    istTest: start.istTest,
    verlauf: [`${SPEZIAL_NAME[a.typ].symbol} ${start.titel}: Los geht's!`],
    geschafft: false,
    gescheitert: false,
  };
  if (a.typ === 'rennen') s.rennen = { runde: 1, punkte: Object.fromEntries(a.figuren.map((f) => [f.id, 0])), gezogen: [], boostGenutzt: [], imZiel: [], platz: [], verfolger: 0, schaden: {} };
  if (a.typ === 'labyrinth') {
    const karte = labyrinthErzeugen(a.seed, a.breite, a.hoehe);
    s.labyrinth = { karte, x: karte.start.x, y: karte.start.y, besucht: [schluessel(karte.start)], sackgassen: 0, hinweis: false };
  }
  if (a.typ === 'raetsel') s.raetsel = { versuche: [] };

  for (const e of liste) {
    if (e.kampfId !== s.id || e.art === 'spStart' || s.ende) continue;
    if (e.art === 'spEnde') {
      s.ende = e.ergebnis;
      s.verlauf.push(e.ergebnis === 'geschafft' ? '🏆 Geschafft!' : e.ergebnis === 'gescheitert' ? '💀 Gescheitert.' : '⏹️ Abgebrochen.');
      continue;
    }
    if (a.typ === 'rennen' && s.rennen) rennenSchritt(a, s.rennen, s, e);
    if (a.typ === 'labyrinth' && s.labyrinth) labyrinthSchritt(s.labyrinth, s, e);
    if (a.typ === 'raetsel' && s.raetsel) raetselSchritt(a, s.raetsel, s, e);
  }
  return s;
}

function rennenSchritt(a: Extract<SpezialAufbau, { typ: 'rennen' }>, r: RennStand, s: SpezialStand, e: SpezialEreignis) {
  if (e.art === 'spRennen') {
    const f = a.figuren.find((x) => x.id === e.wer);
    if (!f || r.gezogen.includes(f.id) || r.imZiel.includes(f.id)) return;
    if (e.boost !== undefined && r.boostGenutzt.includes(f.id)) return;
    const p = rennPunkte(f, e.wurf, e.boost);
    r.gezogen.push(f.id);
    if (e.boost !== undefined) r.boostGenutzt.push(f.id);
    r.punkte[f.id] = Math.min(a.ziel, (r.punkte[f.id] ?? 0) + p);
    s.verlauf.push(`${f.name}: +${p}${e.boost !== undefined ? ' (Boost!)' : ''} → ${r.punkte[f.id]}/${a.ziel}`);
    if (r.punkte[f.id] >= a.ziel) {
      r.imZiel.push(f.id);
      r.platz.push(f.id);
      s.verlauf.push(`🏁 ${f.name} ist im Ziel (Platz ${r.platz.length})!`);
      if (r.imZiel.length === a.figuren.length) s.geschafft = true;
    }
  }
  if (e.art === 'spVerfolger') {
    if (a.verfolger && r.runde >= a.verfolger.ab) {
      r.verfolger += e.wurf + a.verfolger.bonus;
      s.verlauf.push(`${a.verfolger.name}: +${e.wurf + a.verfolger.bonus} → ${r.verfolger}`);
      for (const f of a.figuren) {
        if (r.imZiel.includes(f.id) || r.punkte[f.id] > r.verfolger) continue;
        r.schaden[f.id] = (r.schaden[f.id] ?? 0) + e.schaden;
        s.verlauf.push(`⚠️ ${a.verfolger.name} holen ${f.name} ein: −${e.schaden} Leben`);
      }
    }
    r.runde += 1;
    r.gezogen = [];
    s.verlauf.push(`— Runde ${r.runde} —`);
  }
}

function labyrinthSchritt(l: LabyrinthStand, s: SpezialStand, e: SpezialEreignis) {
  if (e.art === 'spHinweis') {
    if (!l.hinweis) s.verlauf.push('❄️ Eisblaue Markierungen leuchten auf.');
    l.hinweis = true;
    return;
  }
  if (e.art !== 'spSchritt' || s.geschafft) return;
  if (!offenZwischen(l.karte, { x: l.x, y: l.y }, { x: e.x, y: e.y })) return;
  l.x = e.x;
  l.y = e.y;
  const k = schluessel(e);
  const neu = !l.besucht.includes(k);
  if (neu) l.besucht.push(k);
  if (e.x === l.karte.ziel.x && e.y === l.karte.ziel.y) {
    s.geschafft = true;
    s.verlauf.push('✨ Ihr habt die Mitte gefunden!');
  } else if (neu && ausgaenge(l.karte, e).length === 1) {
    l.sackgassen += 1;
    s.verlauf.push(`🧱 Sackgasse! (${l.sackgassen}) – 1 Erschöpfung, wenn die Spielleitung will.`);
  }
}

function raetselSchritt(a: Extract<SpezialAufbau, { typ: 'raetsel' }>, r: RaetselStand, s: SpezialStand, e: SpezialEreignis) {
  if (e.art !== 'spEingabe' || s.geschafft || s.gescheitert || e.code.length !== a.code.length) return;
  const richtig = e.code.filter((z, i) => z === a.code[i]).length;
  r.versuche.push({ code: e.code, richtig, wer: e.wer });
  const wer = a.figuren.find((f) => f.id === e.wer)?.name ?? 'Jemand';
  if (richtig === a.code.length) {
    s.geschafft = true;
    s.verlauf.push(`🔓 ${wer} öffnet das Schloss: ${e.code.join(' ')}`);
    return;
  }
  s.verlauf.push(`🔒 ${wer} probiert ${e.code.join(' ')}: ${richtig} an der richtigen Stelle.`);
  if (r.versuche.length >= a.versuche) {
    s.gescheitert = true;
    s.verlauf.push('💥 Keine Versuche mehr – die Spielleitung entscheidet, was passiert.');
  }
}

/** Welche Stellen des Codes sieht diese Figur? Jede Figur bekommt eine Stelle, bei wenigen Figuren auch mehrere. */
export function raetselTeile(a: Extract<SpezialAufbau, { typ: 'raetsel' }>, figurId: string | undefined): number[] {
  const n = a.figuren.length;
  const i = a.figuren.findIndex((f) => f.id === figurId);
  if (i < 0 || !n) return [];
  return a.code.map((_, p) => p).filter((p) => p % n === i);
}

/** Schaden aus dem Rennen für eine Figur (für das Leben nach dem Spiel). */
export function spezialSchaden(s: SpezialStand, charakterId: string): number {
  return s.rennen?.schaden[charakterId] ?? 0;
}

// ---------- Labyrinth ----------

export interface Labyrinth {
  breite: number;
  hoehe: number;
  /** je Zelle offene Seiten: Bits 1 = oben, 2 = rechts, 4 = unten, 8 = links */
  offen: number[];
  start: { x: number; y: number };
  ziel: { x: number; y: number };
  /** kürzester Weg vom Start zum Ziel (für die Markierungen) */
  weg: string[];
}

const RICHTUNG = [
  { bit: 1, dx: 0, dy: -1, gegen: 4 },
  { bit: 2, dx: 1, dy: 0, gegen: 8 },
  { bit: 4, dx: 0, dy: 1, gegen: 1 },
  { bit: 8, dx: -1, dy: 0, gegen: 2 },
];

function schluessel(p: { x: number; y: number }): string {
  return `${p.x},${p.y}`;
}

/** Perfektes Labyrinth (jede Zelle erreichbar, genau ein Weg) per Tiefensuche. Start unten Mitte, Ziel = am weitesten entfernte Zelle. */
export function labyrinthErzeugen(seed: number, breite: number, hoehe: number): Labyrinth {
  const z = zufallAus(seed);
  const offen = new Array<number>(breite * hoehe).fill(0);
  const start = { x: Math.floor(breite / 2), y: hoehe - 1 };
  const gesehen = new Set<string>([schluessel(start)]);
  const stapel = [start];
  while (stapel.length) {
    const c = stapel[stapel.length - 1];
    const moegl = RICHTUNG.filter((r) => {
      const nx = c.x + r.dx;
      const ny = c.y + r.dy;
      return nx >= 0 && ny >= 0 && nx < breite && ny < hoehe && !gesehen.has(`${nx},${ny}`);
    });
    if (!moegl.length) {
      stapel.pop();
      continue;
    }
    const r = moegl[Math.floor(z() * moegl.length)];
    const n = { x: c.x + r.dx, y: c.y + r.dy };
    offen[c.y * breite + c.x] |= r.bit;
    offen[n.y * breite + n.x] |= r.gegen;
    gesehen.add(schluessel(n));
    stapel.push(n);
  }
  const k: Labyrinth = { breite, hoehe, offen, start, ziel: start, weg: [] };
  // Breitensuche vom Start: weiteste Zelle wird das Ziel
  const vor = new Map<string, string | null>([[schluessel(start), null]]);
  const schlange = [start];
  let letzte = start;
  while (schlange.length) {
    const c = schlange.shift()!;
    letzte = c;
    for (const n of ausgaenge(k, c)) {
      if (vor.has(schluessel(n))) continue;
      vor.set(schluessel(n), schluessel(c));
      schlange.push(n);
    }
  }
  k.ziel = letzte;
  const weg: string[] = [];
  for (let p: string | null | undefined = schluessel(letzte); p; p = vor.get(p)) weg.unshift(p);
  k.weg = weg;
  return k;
}

export function ausgaenge(k: Labyrinth, p: { x: number; y: number }): { x: number; y: number }[] {
  const o = k.offen[p.y * k.breite + p.x] ?? 0;
  return RICHTUNG.filter((r) => o & r.bit).map((r) => ({ x: p.x + r.dx, y: p.y + r.dy }));
}

export function offenZwischen(k: Labyrinth, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return ausgaenge(k, a).some((n) => n.x === b.x && n.y === b.y);
}

/** Sichtbar sind besuchte Felder und die direkt erreichbaren Nachbarn der Gruppe (Nebel). */
export function labyrinthSichtbar(l: LabyrinthStand): Set<string> {
  const s = new Set(l.besucht);
  for (const n of ausgaenge(l.karte, l)) s.add(schluessel(n));
  return s;
}
