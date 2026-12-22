import { EIGENSCHAFTEN, eigenschaft, ZEICHEN } from '../data/raetsel';
import type { Charakter, Folge, StatId, WuerfelArt } from './typen';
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
  /** Punkte beim Start (negativ = Rückstand aus einer Konsequenz) */
  start?: number;
}

export interface Verfolger {
  name: string;
  symbol?: string;
  /** ab dieser Runde schwimmen/laufen sie mit */
  ab: number;
  /** Bonus auf den W20 je Runde */
  bonus: number;
  /** Schaden für Eingeholte */
  schaden: WuerfelArt;
}

/** Figur, die im Labyrinth reihum führt */
export interface LabyrinthFigur {
  id: string;
  name: string;
  /** zusätzliche Schritte (Wahrnehmung / 4) */
  bonus: number;
  istTest?: boolean;
}

/** Ein Spruch über das Zeichen an einer Stelle, den nur eine Figur hört. */
export interface Spruch {
  stelle: number;
  /** ID aus data/raetsel.ts */
  eigenschaft: string;
  text: string;
  an: string;
  luege?: true;
}

export type SpezialAufbau = { folgen?: Folge[] } & (
  | { typ: 'rennen'; ziel: number; stat: StatId; boostStat: StatId; figuren: RennFigur[]; verfolger?: Verfolger; was: string }
  | { typ: 'labyrinth'; seed: number; breite: number; hoehe: number; figuren?: LabyrinthFigur[]; siegel?: number; schleifen?: number; waechter?: string; stil?: 'eis' | 'wurzel' }
  | { typ: 'raetsel'; code: string[]; zeichen: string[]; versuche: number; figuren: { id: string; name: string }[]; frage: string; sprueche?: Spruch[] }
);

/** Vorgabe in einer Szene (Mission-Daten); fehlende Werte füllt `spezialAufbauen`. */
export type SpezialVorgabe = { folgen?: Folge[] } & (
  | { typ: 'rennen'; ziel?: number; stat?: StatId; boostStat?: StatId; verfolger?: Partial<Verfolger> & { name: string }; was?: string }
  | { typ: 'labyrinth'; breite?: number; hoehe?: number; siegel?: number; waechter?: string; stil?: 'eis' | 'wurzel' }
  | { typ: 'raetsel'; versuche?: number; frage?: string }
);

/** Felder, die der Wächter nach jedem Zug läuft */
export const WAECHTER_SCHRITTE = 2;
/** So weit reicht das Licht der Gruppe in einem geraden Gang */
const SICHTWEITE = 3;

/** Aufbau beim Start (Spielleitung): Werte der Figuren und Zufall werden festgeschrieben, damit alle dasselbe sehen. */
export function spezialAufbauen(v: SpezialVorgabe, figuren: Charakter[], zufall: () => number, rueckstand: Record<string, number> = {}): SpezialAufbau {
  const folgen = v.folgen ? { folgen: v.folgen } : {};
  if (v.typ === 'rennen') {
    const stat = v.stat ?? 'geschick';
    const boostStat = v.boostStat ?? 'ausdauer';
    return {
      ...folgen,
      typ: 'rennen',
      ziel: v.ziel ?? 100,
      stat,
      boostStat,
      was: v.was ?? 'Laufen',
      figuren: figuren.map((c) => {
        const w = gesamtWerte(c);
        return { id: c.id, name: c.name, statWert: w[stat], boostWert: w[boostStat], istTest: c.istTest || undefined, ...(rueckstand[c.id] ? { start: -rueckstand[c.id] } : {}) };
      }),
      verfolger: v.verfolger ? { ab: 2, bonus: 4, schaden: 'W6', ...v.verfolger } : undefined,
    };
  }
  if (v.typ === 'labyrinth')
    return {
      ...folgen,
      typ: 'labyrinth',
      seed: Math.floor(zufall() * 1e9),
      breite: v.breite ?? 9,
      hoehe: v.hoehe ?? 11,
      siegel: v.siegel ?? 3,
      schleifen: 12,
      waechter: v.waechter ?? 'Der Wächter',
      ...(v.stil ? { stil: v.stil } : {}),
      figuren: figuren.map((c) => ({ id: c.id, name: c.name, bonus: Math.floor(gesamtWerte(c).wahrnehmung / 4), istTest: c.istTest || undefined })),
    };
  const zeichen = Object.keys(ZEICHEN);
  const code = mischen(zeichen, zufall).slice(0, figuren.length > 2 ? 4 : 3);
  return {
    ...folgen,
    typ: 'raetsel',
    zeichen,
    code,
    sprueche: spruecheVerteilen(code, figuren.map((c) => c.id), zufall),
    versuche: v.versuche ?? 3,
    figuren: figuren.map((c) => ({ id: c.id, name: c.name })),
    frage: v.frage ?? 'Ein Schloss mit Zeichen. Stimmen flüstern jedem von euch etwas anderes zu – legt eure Sprüche zusammen.',
  };
}

function mischen<T>(liste: T[], zufall: () => number): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Zeichen, auf die alle genannten Eigenschaften passen. */
export function passendeZeichen(ids: string[]): string[] {
  return Object.keys(ZEICHEN).filter((z) => ids.every((id) => eigenschaft(id)?.passt.includes(z)));
}

/** Paare von Eigenschaften, die zusammen genau dieses Zeichen ergeben (einzeln passen sie auf mehrere). */
export function spruchPaare(zeichen: string): [string, string][] {
  const p: [string, string][] = [];
  EIGENSCHAFTEN.forEach((a, i) => {
    for (const b of EIGENSCHAFTEN.slice(i + 1)) {
      const rest = passendeZeichen([a.id, b.id]);
      if (rest.length === 1 && rest[0] === zeichen) p.push([a.id, b.id]);
    }
  });
  return p;
}

/** Falsche Eigenschaften, die mit keinem der beiden wahren Sprüche zusammenpassen: Dann ist die Lüge eindeutig zu finden. */
export function luegenZu([a, b]: [string, string]): string[] {
  return EIGENSCHAFTEN.map((e) => e.id).filter((id) => !passendeZeichen([a, id]).length && !passendeZeichen([b, id]).length);
}

/**
 * Je Stelle zwei wahre Sprüche, an einer Stelle zusätzlich eine Lüge (ab zwei Figuren). Die Sprüche zu einer Stelle gehen
 * reihum an verschiedene Figuren, damit niemand allein eine Lösung kennt.
 */
function spruecheVerteilen(code: string[], ids: string[], zufall: () => number): Spruch[] {
  if (!ids.length) return [];
  const wahl = <T>(l: T[]) => l[Math.floor(zufall() * l.length)];
  const paare = code.map((z) => wahl(spruchPaare(z)));
  const moeglich = paare.map((_, i) => i).filter((i) => luegenZu(paare[i]).length);
  const luegeAn = ids.length > 1 && moeglich.length ? wahl(moeglich) : -1;
  const reihe = mischen(ids, zufall);
  let n = 0;
  return paare.flatMap((paar, stelle) => {
    const alle: { id: string; luege?: true }[] = paar.map((id) => ({ id }));
    if (stelle === luegeAn) alle.push({ id: wahl(luegenZu(paar)), luege: true });
    return mischen(alle, zufall).map(({ id, luege }) => ({ stelle, eigenschaft: id, text: wahl(eigenschaft(id)!.sprueche), an: reihe[n++ % reihe.length], ...(luege ? { luege } : {}) }));
  });
}

/** Sprüche, die diese Figur hört, nach Stelle sortiert. */
export function raetselSprueche(a: Extract<SpezialAufbau, { typ: 'raetsel' }>, figurId: string | undefined): Spruch[] {
  return (a.sprueche ?? []).filter((x) => x.an === figurId);
}

// ---------- Ereignisse ----------

export type SpezialEingabeArt =
  | { art: 'spStart'; titel: string; aufbau: SpezialAufbau; istTest?: boolean }
  | { art: 'spRennen'; wer: string; wurf: number; boost?: number }
  | { art: 'spVerfolger'; wurf: number; schaden: number }
  | { art: 'spSchritt'; wer?: string; x: number; y: number }
  | { art: 'spLos'; wer: string; wurf: number }
  | { art: 'spWeiter'; wer: string }
  | { art: 'spHinweis' }
  | { art: 'spTipp' }
  | { art: 'spVersuch' }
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
  seed: number;
  /** Felder mit Siegeln; die Mitte öffnet sich erst, wenn alle gefunden sind */
  siegel: string[];
  gefunden: string[];
  /** reihum führen; fehlt bei Labyrinthen vor 0.12.0 (freie Bewegung). schritte: null = noch nicht gewürfelt */
  zug?: { figuren: LabyrinthFigur[]; dran: number; schritte: number | null; zuege: number };
  /** schlaf: so viele Züge bleibt er noch liegen */
  waechter?: { name: string; x: number; y: number; schlaf: number };
  schaden: Record<string, number>;
}

export interface RaetselStand {
  versuche: { code: string[]; richtig: number; wer?: string }[];
  /** Spielleitung hat verraten, an welcher Stelle gelogen wird */
  tipp: boolean;
  /** erlaubte Versuche (inkl. zusätzlicher) */
  erlaubt: number;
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
  if (a.typ === 'rennen') s.rennen = { runde: 1, punkte: Object.fromEntries(a.figuren.map((f) => [f.id, f.start ?? 0])), gezogen: [], boostGenutzt: [], imZiel: [], platz: [], verfolger: 0, schaden: {} };
  if (a.typ === 'rennen') for (const f of a.figuren) if (f.start) s.verlauf.push(`${f.name} startet mit ${-f.start} Punkten Rückstand.`);
  if (a.typ === 'labyrinth') {
    const { karte, siegel } = labyrinthAufbau(a);
    s.labyrinth = { karte, x: karte.start.x, y: karte.start.y, besucht: [schluessel(karte.start)], sackgassen: 0, hinweis: false, seed: a.seed, siegel, gefunden: [], schaden: {} };
    if (a.figuren?.length) {
      s.labyrinth.zug = { figuren: a.figuren, dran: 0, schritte: null, zuege: 0 };
      if (a.waechter) s.labyrinth.waechter = { name: a.waechter, ...karte.ziel, schlaf: Math.max(3, a.figuren.length) };
    }
  }
  if (a.typ === 'raetsel') s.raetsel = { versuche: [], tipp: false, erlaubt: a.versuche };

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
    if (!l.hinweis) s.verlauf.push('✨ Markierungen leuchten auf und zeigen den Weg.');
    l.hinweis = true;
    return;
  }
  if (s.geschafft) return;
  const z = l.zug;
  if (z) {
    const f = z.figuren[z.dran];
    if ((e.art === 'spLos' || e.art === 'spSchritt' || e.art === 'spWeiter') && e.wer !== f.id) return;
    if (e.art === 'spLos' && z.schritte === null) {
      z.schritte = e.wurf + f.bonus;
      s.verlauf.push(`🎲 ${f.name} führt: ${z.schritte} Schritte`);
      return;
    }
    if (e.art === 'spWeiter') return labyrinthZugEnde(l, s);
    if (e.art === 'spSchritt' && !z.schritte) return;
  }
  if (e.art !== 'spSchritt') return;
  if (!offenZwischen(l.karte, { x: l.x, y: l.y }, { x: e.x, y: e.y })) return;
  l.x = e.x;
  l.y = e.y;
  if (z) z.schritte = (z.schritte ?? 0) - 1;
  const k = schluessel(e);
  const neu = !l.besucht.includes(k);
  if (neu) l.besucht.push(k);
  const siegel = l.siegel.includes(k) && !l.gefunden.includes(k);
  if (siegel) {
    l.gefunden.push(k);
    s.verlauf.push(`🔷 Siegel ${l.gefunden.length} von ${l.siegel.length} gefunden!${l.gefunden.length === l.siegel.length ? ' Die Mitte ist offen.' : ''}`);
  }
  if (e.x === l.karte.ziel.x && e.y === l.karte.ziel.y) {
    if (l.gefunden.length === l.siegel.length) {
      s.geschafft = true;
      s.verlauf.push('✨ Ihr habt die Mitte gefunden!');
      return;
    }
    if (neu) s.verlauf.push(`🚪 Die Mitte ist verschlossen: Es fehlen noch ${l.siegel.length - l.gefunden.length} Siegel.`);
  }
  if (z && l.waechter && !l.waechter.schlaf && l.waechter.x === l.x && l.waechter.y === l.y) return labyrinthZugEnde(l, s);
  if (neu && !siegel && !(l.karte.ziel.x === e.x && l.karte.ziel.y === e.y) && ausgaenge(l.karte, e).length === 1) {
    l.sackgassen += 1;
    if (z) {
      s.verlauf.push('🧱 Sackgasse! Der Rest des Zuges ist verloren.');
      return labyrinthZugEnde(l, s);
    }
    s.verlauf.push(`🧱 Sackgasse! (${l.sackgassen})`);
  }
  if (z && z.schritte === 0) labyrinthZugEnde(l, s);
}

/** Zug weitergeben; danach bewegt sich der Wächter auf die Gruppe zu und trifft notfalls die Figur, die geführt hat. */
function labyrinthZugEnde(l: LabyrinthStand, s: SpezialStand) {
  const z = l.zug!;
  const f = z.figuren[z.dran];
  z.schritte = null;
  z.zuege += 1;
  z.dran = (z.dran + 1) % z.figuren.length;
  const w = l.waechter;
  if (!w) return;
  if (w.schlaf > 0) {
    w.schlaf -= 1;
    if (!w.schlaf) s.verlauf.push(`👣 ${w.name} ist wach und sucht euch.`);
    return;
  }
  const pfad = labyrinthWeg(l.karte, w, l);
  const n = pfad[Math.min(WAECHTER_SCHRITTE, pfad.length) - 1];
  if (n) {
    w.x = n.x;
    w.y = n.y;
  }
  if (w.x !== l.x || w.y !== l.y) return;
  // Schaden aus dem Seed: Alle Handys rechnen denselben Wert aus
  const schaden = 1 + Math.floor(zufallAus(l.seed + z.zuege * 101)() * 6);
  l.schaden[f.id] = (l.schaden[f.id] ?? 0) + schaden;
  s.verlauf.push(`⚠️ ${w.name} erwischt euch! ${f.name}: −${schaden} Leben. Ihr vertreibt ihn für den Moment.`);
  w.x = l.karte.ziel.x;
  w.y = l.karte.ziel.y;
  w.schlaf = Math.max(3, z.figuren.length);
}

function raetselSchritt(a: Extract<SpezialAufbau, { typ: 'raetsel' }>, r: RaetselStand, s: SpezialStand, e: SpezialEreignis) {
  if (e.art === 'spTipp') {
    const luege = a.sprueche?.find((x) => x.luege);
    if (!r.tipp && luege) s.verlauf.push(`💡 Eine Stimme zittert: Über Stelle ${luege.stelle + 1} wurde gelogen.`);
    r.tipp = true;
    return;
  }
  if (e.art === 'spVersuch') {
    if (s.geschafft) return;
    r.erlaubt += 1;
    s.gescheitert = false;
    s.verlauf.push('🔁 Ihr bekommt noch einen Versuch.');
    return;
  }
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
  if (r.versuche.length >= r.erlaubt) {
    s.gescheitert = true;
    s.verlauf.push('💥 Keine Versuche mehr – die Spielleitung entscheidet, was passiert.');
  }
}

/** Rätsel vor 0.12.0 (ohne Sprüche): Welche Stellen des Codes sieht diese Figur? Jede Figur bekommt eine Stelle, bei wenigen Figuren auch mehrere. */
export function raetselTeile(a: Extract<SpezialAufbau, { typ: 'raetsel' }>, figurId: string | undefined): number[] {
  const n = a.figuren.length;
  const i = a.figuren.findIndex((f) => f.id === figurId);
  if (i < 0 || !n) return [];
  return a.code.map((_, p) => p).filter((p) => p % n === i);
}

/** Schaden aus Rennen oder Labyrinth für eine Figur (für das Leben nach dem Spiel). */
export function spezialSchaden(s: SpezialStand, charakterId: string): number {
  return s.rennen?.schaden[charakterId] ?? s.labyrinth?.schaden[charakterId] ?? 0;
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

/**
 * Perfektes Labyrinth (jede Zelle erreichbar, genau ein Weg) per Tiefensuche. Start unten Mitte, Ziel = am weitesten entfernte Zelle.
 * `schleifen` bricht zusätzlich Wände auf, damit man dem Wächter ausweichen kann.
 */
export function labyrinthErzeugen(seed: number, breite: number, hoehe: number, schleifen = 0): Labyrinth {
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
  for (let n = 0, versuch = 0; n < schleifen && versuch < 200; versuch++) {
    const x = Math.floor(z() * breite);
    const y = Math.floor(z() * hoehe);
    const r = RICHTUNG[Math.floor(z() * 4)];
    const nx = x + r.dx;
    const ny = y + r.dy;
    if (nx < 0 || ny < 0 || nx >= breite || ny >= hoehe || offen[y * breite + x] & r.bit) continue;
    offen[y * breite + x] |= r.bit;
    offen[ny * breite + nx] |= r.gegen;
    n++;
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

type Punkt = { x: number; y: number };

/** Der Stand wird bei jedem Ereignis neu berechnet; Gänge und Siegel ändern sich dabei nie. */
let zuletzt: { key: string; karte: Labyrinth; siegel: string[] } | undefined;
function labyrinthAufbau(a: Extract<SpezialAufbau, { typ: 'labyrinth' }>) {
  const key = [a.seed, a.breite, a.hoehe, a.schleifen, a.siegel].join();
  if (zuletzt?.key !== key) {
    const karte = labyrinthErzeugen(a.seed, a.breite, a.hoehe, a.schleifen);
    zuletzt = { key, karte, siegel: siegelSetzen(karte, a.siegel ?? 0) };
  }
  return zuletzt;
}

/** Kürzester Weg (ohne Startfeld, mit Ziel); `erlaubt` begrenzt die Felder. Leer = kein Weg oder schon da. */
export function labyrinthWeg(k: Labyrinth, von: Punkt, nach: Punkt, erlaubt?: Set<string>): Punkt[] {
  const start = { x: von.x, y: von.y };
  const vor = new Map<string, Punkt | null>([[schluessel(start), null]]);
  const schlange: Punkt[] = [start];
  while (schlange.length) {
    const c = schlange.shift()!;
    if (c.x === nach.x && c.y === nach.y) {
      const weg: Punkt[] = [];
      for (let p: Punkt | null = c; p; p = vor.get(schluessel(p)) ?? null) weg.unshift(p);
      return weg.slice(1);
    }
    for (const n of ausgaenge(k, c)) {
      const key = schluessel(n);
      if (vor.has(key) || (erlaubt && !erlaubt.has(key))) continue;
      vor.set(key, c);
      schlange.push(n);
    }
  }
  return [];
}

function punkt(key: string): Punkt {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
}

/** Siegel in Sackgassen, möglichst weit weg vom Start und voneinander (immer gleich bei gleichem Labyrinth). */
function siegelSetzen(k: Labyrinth, anzahl: number): string[] {
  const tabu = [schluessel(k.start), schluessel(k.ziel)];
  const alle = Array.from({ length: k.breite * k.hoehe }, (_, i) => ({ x: i % k.breite, y: Math.floor(i / k.breite) })).filter((p) => !tabu.includes(schluessel(p)));
  const enden = alle.filter((p) => ausgaenge(k, p).length === 1);
  const kandidaten = enden.length >= anzahl ? enden : alle;
  const siegel: Punkt[] = [];
  while (siegel.length < Math.min(anzahl, kandidaten.length)) {
    // Abstand zum nächsten schon belegten Feld
    const naehe = (p: Punkt) => Math.min(...[k.start, k.ziel, ...siegel].map((q) => labyrinthWeg(k, q, p).length));
    siegel.push(kandidaten.filter((p) => !siegel.includes(p)).reduce((a, b) => (naehe(b) > naehe(a) ? b : a)));
  }
  return siegel.map(schluessel);
}

/** Nächstes Ziel der Gruppe: das nächstgelegene fehlende Siegel, danach die Mitte. */
export function labyrinthZiel(l: LabyrinthStand): Punkt {
  const offen = l.siegel.filter((x) => !l.gefunden.includes(x)).map(punkt);
  if (!offen.length) return l.karte.ziel;
  return offen.reduce((a, b) => (labyrinthWeg(l.karte, l, b).length < labyrinthWeg(l.karte, l, a).length ? b : a));
}

/** Himmelsrichtung zum nächsten Ziel (Luftlinie, nicht der Weg). */
export function labyrinthRichtung(l: LabyrinthStand): string {
  const z = labyrinthZiel(l);
  const dx = z.x - l.x;
  const dy = z.y - l.y;
  const ns = Math.abs(dy) * 2 >= Math.abs(dx) && dy ? (dy < 0 ? 'Nord' : 'Süd') : '';
  const ow = Math.abs(dx) * 2 >= Math.abs(dy) && dx ? (dx < 0 ? 'West' : 'Ost') : '';
  if (ns && ow) return `${ns}${ow.toLowerCase()}en`;
  return ns || ow ? `${ns || ow}en` : 'hier';
}

/** Wie nah der wache Wächter ist (Weg, nicht Luftlinie). */
export function waechterNaehe(l: LabyrinthStand): 'schlaeft' | 'fern' | 'hoerbar' | 'nah' | undefined {
  if (!l.waechter) return undefined;
  if (l.waechter.schlaf) return 'schlaeft';
  const n = labyrinthWeg(l.karte, l.waechter, l).length;
  return n <= 4 ? 'nah' : n <= 9 ? 'hoerbar' : 'fern';
}

/** Weg zu einem sichtbaren Feld, wenn die Schritte reichen (ohne Zugregel: nur Nachbarfelder). */
export function labyrinthGehbar(l: LabyrinthStand): Map<string, Punkt[]> {
  const r = new Map<string, Punkt[]>();
  const max = l.zug ? (l.zug.schritte ?? 0) : 1;
  const sicht = labyrinthSichtbar(l);
  for (const key of sicht) {
    const weg = labyrinthWeg(l.karte, l, punkt(key), sicht);
    if (weg.length && weg.length <= max) r.set(key, weg);
  }
  return r;
}

/** Sichtbar sind besuchte Felder und die Nachbarn der Gruppe; mit Zugregel reicht das Licht in geraden Gängen weiter (Nebel). */
export function labyrinthSichtbar(l: LabyrinthStand): Set<string> {
  const s = new Set(l.besucht);
  for (const n of ausgaenge(l.karte, l)) {
    let p = n;
    s.add(schluessel(p));
    for (let i = 1; l.zug && i < SICHTWEITE; i++) {
      const q = { x: p.x + n.x - l.x, y: p.y + n.y - l.y };
      if (!offenZwischen(l.karte, p, q)) break;
      s.add(schluessel(q));
      p = q;
    }
  }
  return s;
}
