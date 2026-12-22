import type { SpezialEingabeArt } from './spezial';
import { BALANCE, ELEMENTE } from '../data/balance';
import { skillNachId, zustandText, type Skill, type Zustand } from '../data/skills';
import { gelernteSkills, itemSkills, passivSumme, resistenzen, ruestungsWert, schwaechen, waffe } from './ausruestung';
import type { GegnerId } from '../data/bilder';
import { GEGNER_WERTE } from '../data/gegner';
import { klasseNachId } from '../data/klassen';
import type { Charakter, Element, StatId, WuerfelArt } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

// Kampf (KONZEPT Abschnitte 6, 15, 16, 18). Der Kampf ist ein Log von Ereignissen (dnd/missionen/<id>/kampf.json),
// an das alle nur anhängen. Der Stand wird daraus berechnet; ungültige Ereignisse (falscher Zug, zu weit) werden übergangen.
// So kann jedes Handy selbst ziehen, ohne dass zwei Fassungen sich überschreiben.

// ---------- Karte ----------

/** Feldtypen: . frei, , Schnee (kostet 2), # Fels, ~ Wasser, k Kisten (Deckung, nicht begehbar) */
export type Feld = '.' | ',' | '#' | '~' | 'k';

/** Bodenart der Karte (nur Aussehen): Schiffsplanken, Stein, Schnee, Gras, Sand, Erde */
export type Boden = 'planken' | 'stein' | 'schnee' | 'gras' | 'sand' | 'erde';

export const BODEN_NAME: Record<Boden, string> = { planken: 'Planken', stein: 'Stein', schnee: 'Schnee', gras: 'Gras', sand: 'Sand', erde: 'Erde' };

export interface Karte {
  breite: number;
  hoehe: number;
  /** zeilenweise, Länge breite × hoehe */
  felder: string;
  /** Aussehen der freien Felder; fehlt bei alten Kämpfen → Erde */
  boden?: Boden;
}

/** Bodenart aus dem Szenentext raten (Spielleitung kann sie in der Szene fest vorgeben). */
export function bodenRaten(text: string): Boden {
  const t = text.toLowerCase();
  if (/schiff|deck|laderaum|koje|boot|planke/.test(t)) return 'planken';
  if (/schnee|eis|frost|gletscher/.test(t)) return 'schnee';
  if (/höhle|fels|stein|mauer|labyrinth|kammer|ruine/.test(t)) return 'stein';
  if (/strand|küste|sand|wüste|düne/.test(t)) return 'sand';
  if (/wald|wiese|gras|feld|lichtung/.test(t)) return 'gras';
  return 'erde';
}

/** Kleine, feste Abwandlung je Feld (0–3), damit der Boden nicht gekachelt wirkt. */
export function feldVariante(x: number, y: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 4;
}

export const FELD_NAME: Record<Feld, string> = { '.': 'frei', ',': 'Schnee', '#': 'Fels', '~': 'Wasser', k: 'Kisten' };

export function feld(k: Karte, x: number, y: number): Feld | undefined {
  if (x < 0 || y < 0 || x >= k.breite || y >= k.hoehe) return undefined;
  return k.felder[y * k.breite + x] as Feld;
}

export function begehbar(f: Feld | undefined): boolean {
  return f === '.' || f === ',';
}

export function feldKosten(f: Feld | undefined): number {
  return f === ',' ? 2 : 1;
}

/** Kleiner, reproduzierbarer Zufall (mulberry32). */
export function zufallAus(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Erzeugt eine Karte (8 × 10): Spieler starten unten, Gegner oben, dazwischen Hindernisse.
 * `gelaende` 'schnee' streut Schneefelder ein. Es gibt immer einen Weg von unten nach oben.
 */
export function karteErzeugen(seed: number, gelaende: 'normal' | 'schnee' = 'normal', breite = 8, hoehe = 10, boden?: Boden): Karte {
  for (let versuch = 0; versuch < 20; versuch++) {
    const z = zufallAus(seed + versuch * 7919);
    const f: string[] = [];
    for (let y = 0; y < hoehe; y++) {
      for (let x = 0; x < breite; x++) {
        const rand = y < 2 || y >= hoehe - 2;
        const r = z();
        if (rand) f.push('.');
        else if (r < 0.07) f.push('#');
        else if (r < 0.12) f.push('k');
        else if (r < 0.14) f.push('~');
        else if (gelaende === 'schnee' && r < 0.3) f.push(',');
        else f.push('.');
      }
    }
    const k: Karte = { breite, hoehe, felder: f.join(''), ...(boden ? { boden } : {}) };
    const weg = erreichbar(k, { x: 0, y: hoehe - 1 }, 999, []);
    if (weg.has(`${breite - 1},0`) && weg.has('0,0')) return k;
  }
  return { breite, hoehe, felder: '.'.repeat(breite * hoehe), ...(boden ? { boden } : {}) };
}

/** Felder, die von `start` mit höchstens `punkte` Bewegung erreichbar sind (8 Richtungen), mit Kosten. */
export function erreichbar(k: Karte, start: { x: number; y: number }, punkte: number, besetzt: { x: number; y: number }[]): Map<string, number> {
  const belegt = new Set(besetzt.map((p) => `${p.x},${p.y}`));
  const kosten = new Map<string, number>([[`${start.x},${start.y}`, 0]]);
  const offen: { x: number; y: number; c: number }[] = [{ ...start, c: 0 }];
  while (offen.length) {
    offen.sort((a, b) => a.c - b.c);
    const p = offen.shift()!;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const x = p.x + dx;
        const y = p.y + dy;
        const f = feld(k, x, y);
        const key = `${x},${y}`;
        if (!begehbar(f) || belegt.has(key)) continue;
        const c = p.c + feldKosten(f);
        if (c > punkte || (kosten.has(key) && kosten.get(key)! <= c)) continue;
        kosten.set(key, c);
        offen.push({ x, y, c });
      }
  }
  kosten.delete(`${start.x},${start.y}`);
  return kosten;
}

export function abstand(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

// ---------- Teilnehmer ----------

export interface Teilnehmer {
  id: string;
  art: 'spieler' | 'gegner';
  name: string;
  charakterId?: string;
  gegner?: GegnerId;
  istTest?: boolean;
  x: number;
  y: number;
  leben: number;
  lebenMax: number;
  verteidigung: number;
  ruestung: number;
  bewegung: number;
  initiative: number;
  angriff: AngriffWerte;
  heilt?: { stat: StatId; statWert: number };
  resistenzen?: Element[];
  schwaechen?: Element[];
  mana?: number;
  manaMax?: number;
  /** Boni aus passiven Skills, in `angriff` schon enthalten */
  passiv?: { treffer: number; schaden: number };
  /** aktive Skills (IDs) */
  skills?: string[];
  /** zeitweise Veränderungen; Verteidigung, Rüstung und Bewegung sind schon eingerechnet */
  zustaende?: Zustand[];
  /** Werte der Spielerfigur (für Skills) */
  werte?: Record<StatId, number>;
}

export interface AngriffWerte {
  name: string;
  wuerfel: WuerfelArt;
  reichweite: number;
  stat?: StatId;
  statWert: number;
  /** auf den Trefferwurf */
  bonus: number;
  /** auf den Schaden */
  schadenBonus: number;
  schadensart?: Element;
  element?: Element;
  nachladen?: boolean;
}

/** Angriffswerte eines Skills für diesen Teilnehmer. */
export function skillAngriff(t: Teilnehmer, sk: Skill): AngriffWerte | undefined {
  if (sk.wirkung.typ !== 'angriff') return undefined;
  const w = sk.wirkung;
  const wert = t.werte?.[w.stat] ?? 0;
  return { name: sk.name, wuerfel: w.wuerfel, reichweite: w.reichweite, stat: w.stat, statWert: wert, bonus: Math.floor(wert / 2) + (w.treffer ?? 0) + (t.passiv?.treffer ?? 0), schadenBonus: Math.floor(wert / BALANCE.schadenStatTeiler) + w.bonus + (t.passiv?.schaden ?? 0), schadensart: w.schadensart, element: w.element };
}

/** Braucht der Skill hier Mana? Wer kein Mana hat (z. B. Krieger mit Zauberring), setzt ihn stattdessen einmal pro Kampf ein. */
export function skillMana(t: Teilnehmer, sk: Skill): number {
  return sk.wirkung.typ === 'passiv' || !t.manaMax ? 0 : sk.wirkung.mana;
}

/** Kann der Teilnehmer den Skill jetzt einsetzen? (Mana bzw. einmal pro Kampf) */
export function skillMoeglich(s: KampfStand, t: Teilnehmer, sk: Skill): boolean {
  if (!t.skills?.includes(sk.id) || sk.wirkung.typ === 'passiv') return false;
  const mana = skillMana(t, sk);
  return mana > 0 ? (t.mana ?? 0) >= mana : !s.genutzt.includes(`${t.id}:${sk.id}`);
}

function skillVerbrauchen(s: KampfStand, t: Teilnehmer, sk: Skill) {
  if (sk.wirkung.typ === 'passiv') return;
  const mana = skillMana(t, sk);
  if (mana > 0) t.mana = (t.mana ?? 0) - mana;
  else s.genutzt.push(`${t.id}:${sk.id}`);
}

/** Spielerfigur mit den aktuellen Werten (inkl. Boni und Effekte) für den Kampf. */
export function spielerTeilnehmer(c: Charakter, pos: { x: number; y: number }): Teilnehmer {
  const w = gesamtWerte(c);
  const abg = abgeleitet(c, w);
  const kl = klasseNachId(c.klasse)!;
  const wf = waffe(c);
  const stat = wf?.stat ?? kl.angriff.stat;
  const passiv = { treffer: passivSumme(c, 'treffer'), schaden: passivSumme(c, 'schaden') };
  const angriff: AngriffWerte = wf
    ? { name: wf.name, wuerfel: wf.wuerfel, reichweite: wf.reichweite + (wf.reichweite > 2 ? passivSumme(c, 'reichweite') : 0), stat, statWert: w[stat], bonus: Math.floor(w[stat] / 2) + passiv.treffer, schadenBonus: Math.floor(w[stat] / BALANCE.schadenStatTeiler) + wf.bonus + passiv.schaden, schadensart: wf.schadensart, element: wf.element, nachladen: wf.nachladen }
    : { name: kl.angriff.name, wuerfel: kl.angriff.wuerfel, reichweite: kl.angriff.reichweite, stat, statWert: w[stat], bonus: Math.floor(w[stat] / 2) + passiv.treffer, schadenBonus: Math.floor(w[stat] / BALANCE.schadenStatTeiler) + passiv.schaden };
  const aktive = [...new Set([...gelernteSkills(c), ...itemSkills(c)].filter((x) => x.wirkung.typ !== 'passiv').map((x) => x.id))];
  return {
    id: c.id,
    art: 'spieler',
    name: c.name,
    charakterId: c.id,
    istTest: c.istTest || undefined,
    ...pos,
    lebenMax: abg.leben,
    leben: Math.max(1, Math.min(c.leben ?? abg.leben, abg.leben)),
    verteidigung: BALANCE.verteidigungBasis + Math.floor(w.geschick / 2) + passivSumme(c, 'verteidigung'),
    ruestung: ruestungsWert(c),
    bewegung: abg.bewegung,
    initiative: w.initiative,
    angriff,
    passiv,
    heilt: kl.heilt ? { stat: kl.heilt, statWert: w[kl.heilt] } : undefined,
    resistenzen: resistenzen(c),
    schwaechen: schwaechen(c),
    mana: abg.mana || undefined,
    manaMax: abg.mana || undefined,
    skills: aktive.length ? aktive : undefined,
    werte: w,
  };
}

export function gegnerTeilnehmer(id: GegnerId, nummer: number, pos: { x: number; y: number }): Teilnehmer {
  const g = GEGNER_WERTE[id];
  return {
    id: `g-${id}-${nummer}`,
    art: 'gegner',
    name: `${g.name.replace(/ \(.*\)$/, '')} ${nummer}`,
    gegner: id,
    ...pos,
    leben: g.leben,
    lebenMax: g.leben,
    verteidigung: g.verteidigung,
    ruestung: g.ruestung,
    bewegung: g.bewegung,
    initiative: g.initiative,
    angriff: { name: ELEMENTE[g.schadensart], wuerfel: g.schaden, reichweite: g.reichweite, statWert: 0, bonus: g.angriff, schadenBonus: g.schadenBonus, schadensart: g.schadensart },
    resistenzen: g.resistenzen,
    schwaechen: g.schwaechen,
  };
}

/** Initiative-Wurf je Teilnehmer: W6 + Initiative, höchster zuerst; bei Gleichstand Spieler vor Gegner, dann Name. */
export function reihenfolgeBestimmen(t: Teilnehmer[], w6: () => number): { reihenfolge: string[]; wuerfe: Record<string, number> } {
  const wuerfe: Record<string, number> = {};
  for (const x of t) wuerfe[x.id] = w6() + x.initiative;
  const reihenfolge = [...t]
    .sort((a, b) => wuerfe[b.id] - wuerfe[a.id] || (a.art === b.art ? 0 : a.art === 'spieler' ? -1 : 1) || a.name.localeCompare(b.name, 'de'))
    .map((x) => x.id);
  return { reihenfolge, wuerfe };
}

/** Stellt Spieler unten, Gegner oben auf freie Felder. */
export function aufstellen(k: Karte, spieler: Charakter[], gruppen: { gegner: GegnerId; anzahl: number; leben?: number }[]): Teilnehmer[] {
  const frei = (zeilen: number[]) => {
    const l: { x: number; y: number }[] = [];
    for (const y of zeilen) for (let x = 0; x < k.breite; x++) if (begehbar(feld(k, x, y))) l.push({ x, y });
    return l;
  };
  const mitte = (l: { x: number; y: number }[]) => [...l].sort((a, b) => Math.abs(a.x - k.breite / 2 + 0.5) - Math.abs(b.x - k.breite / 2 + 0.5));
  const unten = mitte(frei([k.hoehe - 1, k.hoehe - 2]));
  const oben = mitte(frei([0, 1]));
  const t: Teilnehmer[] = spieler.map((c, i) => spielerTeilnehmer(c, unten[i % unten.length]));
  let i = 0;
  for (const g of gruppen) for (let n = 1; n <= g.anzahl; n++) t.push({ ...gegnerTeilnehmer(g.gegner, n, oben[i++ % oben.length]), ...(g.leben ? { leben: g.leben, lebenMax: g.leben } : {}) });
  return t;
}

// ---------- Ereignisse ----------

interface EreignisBasis {
  id: string;
  zeit: string;
  kampfId: string;
  /** Gerät */
  von: string;
}

export type KampfEreignis = EreignisBasis &
  (
    | { art: 'start'; titel: string; karte: Karte; teilnehmer: Teilnehmer[]; reihenfolge: string[]; initiative: Record<string, number>; istTest?: boolean }
    | { art: 'bewegen'; wer: string; x: number; y: number }
    | { art: 'angriff'; wer: string; ziel: string; wurf: number; gesamt: number; treffer: boolean; kritisch: boolean; schadenWurf: number; schaden: number; skill?: string; /** Flächenschaden */ weitere?: { ziel: string; schaden: number }[] }
    | { art: 'staerken'; wer: string; ziel: string; skill: string }
    | { art: 'heilen'; wer: string; ziel: string; wurf: number; menge: number; skill?: string }
    | { art: 'leben'; wer: string; delta: number; grund?: string }
    | { art: 'zugEnde'; wer: string }
    | { art: 'ende'; ergebnis: 'sieg' | 'flucht' | 'niederlage'; ep: number }
    // Spezialfelder (lib/spezial.ts) teilen sich das Log, kampfId = ID des Minispiels
    | SpezialEingabeArt
  );

/** Ereignis ohne die Felder, die beim Anhängen ergänzt werden */
export type KampfEingabe = KampfEreignis extends infer E ? (E extends KampfEreignis ? Omit<E, 'id' | 'zeit' | 'von'> : never) : never;

export interface KampfLog {
  format: 'dnd-kampf';
  version: 1;
  ereignisse: KampfEreignis[];
}

/** Beide Würfe eines Angriffs getrennt: erst W20 (Treffer?), dann der Waffenwürfel (Schaden). */
export interface LetzterAngriff {
  id: string;
  wer: string;
  ziel: string;
  mit: string;
  wurf: number;
  bonus: number;
  gesamt: number;
  verteidigung: number;
  treffer: boolean;
  kritisch: boolean;
  wuerfel: WuerfelArt;
  schadenWurf: number;
  rechnung: string;
  schaden: number;
  weitere?: string;
}

export interface KampfStand {
  kampfId: string;
  titel: string;
  karte: Karte;
  teilnehmer: Teilnehmer[];
  reihenfolge: string[];
  initiative: Record<string, number>;
  runde: number;
  /** Index in `reihenfolge` */
  zug: number;
  /** im aktuellen Zug verbrauchte Bewegung */
  bewegt: number;
  /** im aktuellen Zug schon angegriffen oder geheilt */
  aktion: boolean;
  ende?: { ergebnis: 'sieg' | 'flucht' | 'niederlage'; ep: number };
  /** Zeilen für den Kampfverlauf, neueste zuletzt */
  verlauf: string[];
  /** letzter Angriff mit beiden Würfeln (für die Anzeige) */
  letzterAngriff?: LetzterAngriff;
  /** Skills ohne Mana: einmal pro Kampf („wer:skill“) */
  genutzt: string[];
  /** nachladen: Teilnehmer darf bis einschließlich dieser Runde nicht mit der Waffe angreifen */
  nachladen: Record<string, number>;
  istTest?: boolean;
}

function sortiert(e: KampfEreignis[]): KampfEreignis[] {
  return [...e].sort((a, b) => a.zeit.localeCompare(b.zeit) || a.id.localeCompare(b.id));
}

export function ereignisseZusammenfuehren(a: KampfEreignis[], b: KampfEreignis[]): KampfEreignis[] {
  const m = new Map<string, KampfEreignis>();
  for (const e of [...a, ...b]) if (!m.has(e.id)) m.set(e.id, e);
  return sortiert([...m.values()]);
}

export function amZug(s: KampfStand): Teilnehmer | undefined {
  return s.teilnehmer.find((t) => t.id === s.reihenfolge[s.zug]);
}

export function lebt(t: Teilnehmer): boolean {
  return t.leben > 0;
}

/** Nächster Teilnehmer, der noch steht; über das Ende der Liste hinaus beginnt eine neue Runde. */
function weiter(s: KampfStand): void {
  // Betäubte werden übersprungen, höchstens einmal je Figur: danach sind sie eine Weile immun
  for (let i = 0; i < s.reihenfolge.length * 2; i++) {
    s.zug++;
    if (s.zug >= s.reihenfolge.length) {
      s.zug = 0;
      s.runde++;
    }
    const t = amZug(s);
    if (!t || !lebt(t) || kampfLage(s) !== 'laeuft') continue;
    const b = zugBeginn(t);
    if (b.gift) s.verlauf.push(`☠️ ${t.name}: −${b.gift} Leben (${b.giftName})${lebt(t) ? '' : t.art === 'gegner' ? ' – besiegt!' : ' – am Boden!'}`);
    if (b.aussetzen && lebt(t)) s.verlauf.push(`💫 ${t.name} setzt aus (${b.aussetzen}).`);
    if (lebt(t) && !b.aussetzen) break;
  }
  s.bewegt = 0;
  s.aktion = false;
}

/** Berechnet den Stand des letzten Kampfes aus dem Log (null = kein Kampf). */
export function kampfAuswerten(alle: KampfEreignis[]): KampfStand | null {
  const liste = sortiert(alle);
  const start = [...liste].reverse().find((e) => e.art === 'start');
  if (!start || start.art !== 'start') return null;
  const s: KampfStand = {
    kampfId: start.kampfId,
    titel: start.titel,
    karte: start.karte,
    teilnehmer: start.teilnehmer.map((t) => ({ ...t, zustaende: [...(t.zustaende ?? [])] })),
    reihenfolge: start.reihenfolge,
    initiative: start.initiative,
    runde: 1,
    zug: 0,
    bewegt: 0,
    aktion: false,
    verlauf: [`⚔️ ${start.titel}: Kampf beginnt.`],
    genutzt: [],
    nachladen: {},
    istTest: start.istTest,
  };
  const t0 = amZug(s);
  if (t0 && !lebt(t0)) {
    s.zug = -1;
    weiter(s);
    s.runde = 1;
  }
  const nach = (id: string) => s.teilnehmer.find((t) => t.id === id);
  for (const e of liste) {
    if (e.kampfId !== s.kampfId || e.art === 'start' || s.ende) continue;
    const aktiv = amZug(s);
    switch (e.art) {
      case 'bewegen': {
        if (!aktiv || aktiv.id !== e.wer || !lebt(aktiv)) break;
        const besetzt = s.teilnehmer.filter((t) => t.id !== aktiv.id && lebt(t));
        const c = erreichbar(s.karte, aktiv, aktiv.bewegung - s.bewegt, besetzt).get(`${e.x},${e.y}`);
        if (c === undefined) break;
        aktiv.x = e.x;
        aktiv.y = e.y;
        s.bewegt += c;
        break;
      }
      case 'angriff': {
        const ziel = nach(e.ziel);
        if (!aktiv || aktiv.id !== e.wer || s.aktion || !ziel || !lebt(ziel) || ziel.art === aktiv.art) break;
        const sk = e.skill ? skillNachId(e.skill) : undefined;
        if (e.skill && (!sk || !skillMoeglich(s, aktiv, sk))) break;
        const ang = sk ? skillAngriff(aktiv, sk) : aktiv.angriff;
        if (!ang || abstand(aktiv, ziel) > ang.reichweite) break;
        if (!sk && ang.nachladen && (s.nachladen[aktiv.id] ?? 0) >= s.runde) break;
        s.aktion = true;
        if (sk) skillVerbrauchen(s, aktiv, sk);
        else if (ang.nachladen) s.nachladen[aktiv.id] = s.runde + 1;
        const wer = sk ? `${aktiv.name} (${sk.name})` : aktiv.name;
        const rechnung = e.treffer ? schadenRechnung(mitZustand(aktiv, ang), ziel, e.schadenWurf, e.kritisch).text : '';
        const weitere = e.treffer && sk ? flaechenZiele(s, aktiv, ziel, sk).flatMap((t) => (e.weitere ?? []).filter((w) => w.ziel === t.id).map((w) => ({ t, schaden: w.schaden }))) : [];
        s.letzterAngriff = {
          id: e.id,
          wer: aktiv.name,
          ziel: ziel.name,
          mit: sk?.name ?? ang.name,
          wurf: e.wurf,
          bonus: mitZustand(aktiv, ang).bonus,
          gesamt: e.gesamt,
          verteidigung: ziel.verteidigung,
          treffer: e.treffer,
          kritisch: e.kritisch,
          wuerfel: ang.wuerfel,
          schadenWurf: e.schadenWurf,
          rechnung,
          schaden: e.schaden,
          weitere: weitere.map((w) => `${w.t.name} −${w.schaden}`).join(', ') || undefined,
        };
        if (e.treffer) {
          ziel.leben = Math.max(0, ziel.leben - e.schaden);
          s.verlauf.push(`${wer} trifft ${ziel.name}${e.kritisch ? ' kritisch' : ''}: −${e.schaden} Leben (${rechnung})${lebt(ziel) ? '' : ziel.art === 'gegner' ? ' – besiegt!' : ' – am Boden!'}`);
          for (const w of weitere) {
            w.t.leben = Math.max(0, w.t.leben - w.schaden);
            s.verlauf.push(`↳ auch ${w.t.name}: −${w.schaden} Leben${lebt(w.t) ? '' : w.t.art === 'gegner' ? ' – besiegt!' : ' – am Boden!'}`);
          }
          if (sk) s.verlauf.push(...nachTreffer(aktiv, [ziel, ...weitere.map((w) => w.t)], sk, e.schaden));
        } else {
          s.verlauf.push(`${wer} verfehlt ${ziel.name} (${e.gesamt}).`);
        }
        break;
      }
      case 'heilen': {
        const ziel = nach(e.ziel);
        const sk = e.skill ? skillNachId(e.skill) : undefined;
        if (!aktiv || (e.skill && (!sk || sk.wirkung.typ !== 'heilen' || !skillMoeglich(s, aktiv, sk)))) break;
        const rw = sk?.wirkung.typ === 'heilen' ? sk.wirkung.reichweite : 1;
        if (!aktiv || aktiv.id !== e.wer || s.aktion || (!sk && !aktiv.heilt) || !ziel || ziel.art !== aktiv.art || abstand(aktiv, ziel) > rw) break;
        s.aktion = true;
        if (sk) skillVerbrauchen(s, aktiv, sk);
        for (const z of sk ? unterstuetzungsZiele(s, aktiv, ziel, sk) : [ziel]) {
          const vorher = z.leben;
          z.leben = Math.min(z.lebenMax, z.leben + e.menge);
          if (z.leben > vorher || z === ziel) s.verlauf.push(`${aktiv.name} heilt ${z.name}: +${z.leben - vorher} Leben${vorher <= 0 ? ' – steht wieder auf!' : ''}`);
        }
        break;
      }
      case 'staerken': {
        const ziel = nach(e.ziel);
        const sk = skillNachId(e.skill);
        if (!aktiv || aktiv.id !== e.wer || s.aktion || !sk || sk.wirkung.typ !== 'staerken' || !skillMoeglich(s, aktiv, sk)) break;
        if (!ziel || !lebt(ziel) || ziel.art !== aktiv.art || abstand(aktiv, ziel) > sk.wirkung.reichweite) break;
        s.aktion = true;
        skillVerbrauchen(s, aktiv, sk);
        const wen = unterstuetzungsZiele(s, aktiv, ziel, sk);
        for (const z of wen) zustandGeben(z, sk.wirkung.zustand);
        s.verlauf.push(`✨ ${aktiv.name} (${sk.name}): ${wen.map((z) => z.name).join(', ')} – ${zustandText(sk.wirkung.zustand)}`);
        break;
      }
      case 'leben': {
        const ziel = nach(e.wer);
        if (!ziel) break;
        ziel.leben = Math.max(0, Math.min(ziel.lebenMax, ziel.leben + e.delta));
        s.verlauf.push(`Spielleitung: ${ziel.name} ${e.delta > 0 ? '+' : ''}${e.delta} Leben${e.grund ? ` (${e.grund})` : ''}`);
        break;
      }
      case 'zugEnde': {
        if (!aktiv || aktiv.id !== e.wer) break;
        weiter(s);
        break;
      }
      case 'ende':
        s.ende = { ergebnis: e.ergebnis, ep: e.ep };
        s.verlauf.push(e.ergebnis === 'sieg' ? `🏆 Sieg! ${e.ep} EP für jeden.` : e.ergebnis === 'flucht' ? '🏃 Die Gruppe ist geflohen.' : '💀 Die Gruppe ist besiegt.');
        break;
    }
    // Wer am Zug ist und am Boden liegt, wird übersprungen
    const jetzt = amZug(s);
    if (jetzt && !lebt(jetzt) && kampfLage(s) === 'laeuft') weiter(s);
  }
  return s;
}

/** Vorschlag, wie der Kampf ausgeht (für die Spielleitung). */
export function kampfLage(s: KampfStand): 'laeuft' | 'sieg' | 'niederlage' {
  if (!s.teilnehmer.some((t) => t.art === 'gegner' && lebt(t))) return 'sieg';
  if (!s.teilnehmer.some((t) => t.art === 'spieler' && lebt(t))) return 'niederlage';
  return 'laeuft';
}

/** EP für jeden Spieler bei Sieg: Summe der besiegten Gegner (Gruppen-EP). */
export function siegEp(s: KampfStand): number {
  return s.teilnehmer.filter((t) => t.art === 'gegner' && !lebt(t)).reduce((n, t) => n + (t.gegner ? GEGNER_WERTE[t.gegner].ep : 0), 0);
}

/** Mögliche Ziele für den Angriff des Teilnehmers. */
export function ziele(s: KampfStand, a: Teilnehmer, reichweite = a.angriff.reichweite): Teilnehmer[] {
  return s.teilnehmer.filter((t) => t.art !== a.art && lebt(t) && abstand(a, t) <= reichweite);
}

/** Darf der Teilnehmer jetzt mit seiner Waffe angreifen? (Nachladen) */
export function waffeBereit(s: KampfStand, a: Teilnehmer): boolean {
  return !a.angriff.nachladen || (s.nachladen[a.id] ?? 0) < s.runde;
}

// ---------- Zustände, Flächen, Unterstützung (0.14.0) ----------

const summe = (t: Teilnehmer, feld: 'treffer' | 'schaden') => (t.zustaende ?? []).reduce((n, z) => n + (z[feld] ?? 0), 0);

/** Angriffswerte samt zeitweiser Boni und Abzüge des Angreifers. */
export function mitZustand(t: Teilnehmer, ang: AngriffWerte): AngriffWerte {
  if (!t.zustaende?.length) return ang;
  return { ...ang, bonus: ang.bonus + summe(t, 'treffer'), schadenBonus: ang.schadenBonus + summe(t, 'schaden') };
}

function einrechnen(t: Teilnehmer, z: Zustand, richtung: 1 | -1) {
  t.verteidigung += richtung * (z.verteidigung ?? 0);
  t.ruestung += richtung * (z.ruestung ?? 0);
  t.bewegung += richtung * (z.bewegung ?? 0);
}

const IMMUN = 'Wieder wach';

/** Zustand geben. Derselbe Zustand stapelt nicht, sondern beginnt neu; wer gerade ausgesetzt hat, ist kurz immun dagegen. */
export function zustandGeben(t: Teilnehmer, z: Zustand): boolean {
  const liste = t.zustaende ?? [];
  if (z.aussetzen && liste.some((x) => x.name === IMMUN || x.aussetzen)) return false;
  const alt = liste.find((x) => x.name === z.name);
  if (alt) einrechnen(t, alt, -1);
  // Werte zählen `runden` volle eigene Züge: abgezogen wird zu Beginn des Zuges, deshalb einer mehr
  const neu = { ...z, runden: z.runden + (z.gift || z.aussetzen ? 0 : 1) };
  einrechnen(t, neu, 1);
  t.zustaende = [...liste.filter((x) => x !== alt), neu];
  return true;
}

/** Beginn des eigenen Zuges: Gift wirkt, Dauer läuft ab, Betäubte setzen aus. */
export function zugBeginn(t: Teilnehmer): { gift: number; giftName: string; aussetzen?: string } {
  const r: { gift: number; giftName: string; aussetzen?: string } = { gift: 0, giftName: '' };
  const bleibt: Zustand[] = [];
  for (const z of t.zustaende ?? []) {
    if (z.gift) {
      r.gift += z.gift;
      r.giftName = z.name;
    }
    if (z.aussetzen) r.aussetzen = z.name;
    if (z.runden > 1) bleibt.push({ ...z, runden: z.runden - 1 });
    else einrechnen(t, z, -1);
  }
  if (r.aussetzen) bleibt.push({ name: IMMUN, runden: 3 });
  t.zustaende = bleibt;
  t.leben = Math.max(0, t.leben - r.gift);
  return r;
}

/** Weitere Gegner im Umkreis eines Flächenangriffs. */
export function flaechenZiele(s: Pick<KampfStand, 'teilnehmer'>, a: Teilnehmer, ziel: Teilnehmer, sk: Skill): Teilnehmer[] {
  const r = sk.wirkung.typ === 'angriff' ? (sk.wirkung.flaeche ?? 0) : 0;
  return r ? s.teilnehmer.filter((t) => t.id !== ziel.id && t.art !== a.art && lebt(t) && abstand(ziel, t) <= r) : [];
}

/** Halber Schaden für alle anderen im Umkreis (derselbe Schadenswurf, eigene Rüstung und Resistenzen). */
export function flaechenSchaden(s: Pick<KampfStand, 'teilnehmer'>, a: Teilnehmer, ziel: Teilnehmer, sk: Skill, schadenWurf: number): { ziel: string; schaden: number }[] {
  const ang = skillAngriff(a, sk);
  if (!ang) return [];
  return flaechenZiele(s, a, ziel, sk).map((t) => ({ ziel: t.id, schaden: Math.max(1, Math.floor(schadenRechnung(mitZustand(a, ang), t, schadenWurf).schaden / 2)) }));
}

/** Zustand und Lebensraub nach einem Treffer; liefert Zeilen für den Verlauf. */
export function nachTreffer(a: Teilnehmer, getroffen: Teilnehmer[], sk: Skill, schaden: number): string[] {
  const w = sk.wirkung;
  if (w.typ !== 'angriff') return [];
  const zeilen: string[] = [];
  if (w.zustand) {
    for (const t of getroffen.filter(lebt)) zeilen.push(zustandGeben(t, w.zustand) ? `${t.name}: ${w.zustand.name} (${zustandText(w.zustand)})` : `${t.name} ist gerade immun dagegen.`);
  }
  if (w.raub) {
    const plus = Math.min(a.lebenMax - a.leben, Math.floor(schaden / 2));
    a.leben += plus;
    if (plus) zeilen.push(`${a.name}: +${plus} Leben`);
  }
  return zeilen;
}

/** Wen ein Heil- oder Stärkungs-Skill trifft: das Ziel oder alle in Reichweite. */
export function unterstuetzungsZiele(s: Pick<KampfStand, 'teilnehmer'>, a: Teilnehmer, ziel: Teilnehmer, sk: Skill): Teilnehmer[] {
  const w = sk.wirkung;
  if ((w.typ !== 'heilen' && w.typ !== 'staerken') || !w.alle) return [ziel];
  return s.teilnehmer.filter((t) => t.art === a.art && abstand(a, t) <= w.reichweite && (w.typ === 'heilen' || lebt(t)));
}

/** Figuren, die man für diesen Skill antippen kann. Wirkt er auf alle, genügt ein Tipp auf irgendeine davon. */
export function skillZiele(s: KampfStand, a: Teilnehmer, sk: Skill): Teilnehmer[] {
  const w = sk.wirkung;
  if (w.typ === 'angriff') return ziele(s, a, w.reichweite);
  if (w.typ === 'heilen') return heilZiele(s, a, w.reichweite);
  if (w.typ === 'staerken') return s.teilnehmer.filter((t) => t.art === a.art && lebt(t) && abstand(a, t) <= w.reichweite);
  return [];
}

/** Mögliche Ziele zum Heilen (eigene Seite, Nachbarfeld oder man selbst). */
export function heilZiele(s: KampfStand, a: Teilnehmer, reichweite?: number): Teilnehmer[] {
  if (!a.heilt && reichweite === undefined) return [];
  return s.teilnehmer.filter((t) => t.art === a.art && t.leben < t.lebenMax && abstand(a, t) <= (reichweite ?? 1));
}

/** Erreichbare Felder des Teilnehmers im aktuellen Zug. */
export function zugFelder(s: KampfStand, a: Teilnehmer): Map<string, number> {
  if (amZug(s)?.id !== a.id || s.ende) return new Map();
  return erreichbar(s.karte, a, a.bewegung - s.bewegt, s.teilnehmer.filter((t) => t.id !== a.id && lebt(t)));
}

/** Angriff auswerten: Treffer bei W20 + Bonus ≥ Verteidigung (20 immer, 1 nie); Schaden = Würfel + Bonus − Rüstung, mind. 1, kritisch doppelt. */
export function angriffAuswerten(
  a: Teilnehmer,
  ziel: Teilnehmer,
  wurf: number,
  schadenWurf: number,
  ang: AngriffWerte = a.angriff,
): { gesamt: number; treffer: boolean; kritisch: boolean; schaden: number; rechnung: string } {
  ang = mitZustand(a, ang);
  const gesamt = wurf + ang.bonus;
  const kritisch = wurf === 20;
  const treffer = kritisch || (wurf !== 1 && gesamt >= ziel.verteidigung);
  const r = schadenRechnung(ang, ziel, schadenWurf, kritisch);
  return { gesamt, treffer, kritisch, schaden: treffer ? r.schaden : 0, rechnung: treffer ? r.text : '' };
}

/**
 * Schaden (KONZEPT 6.3): Würfel + Bonus − Rüstung, mind. 1. Schlag ignoriert Rüstung, Schnitt doppelt gegen Rüstung 0.
 * Schwäche gegen Schadensart oder Element: doppelt, Resistenz: halb (mind. 1). Kritisch: doppelt.
 */
export function schadenBerechnen(ang: Pick<AngriffWerte, 'schadenBonus' | 'schadensart' | 'element'>, ziel: Pick<Teilnehmer, 'ruestung' | 'resistenzen' | 'schwaechen'>, schadenWurf: number, kritisch = false): number {
  return schadenRechnung({ wuerfel: 'W6', ...ang }, ziel, schadenWurf, kritisch).schaden;
}

/** Wie `schadenBerechnen`, dazu der Rechenweg, z. B. „W4: 3 +2 Bonus −1 Rüstung“. */
export function schadenRechnung(ang: Pick<AngriffWerte, 'wuerfel' | 'schadenBonus' | 'schadensart' | 'element'>, ziel: Pick<Teilnehmer, 'ruestung' | 'resistenzen' | 'schwaechen'>, schadenWurf: number, kritisch = false): { schaden: number; text: string } {
  const ruestung = ang.schadensart === 'schlag' ? 0 : Math.max(0, ziel.ruestung);
  const t = [`${ang.wuerfel}: ${schadenWurf}`];
  if (ang.schadenBonus) t.push(`${ang.schadenBonus > 0 ? '+' : '−'}${Math.abs(ang.schadenBonus)} Bonus`);
  if (ruestung) t.push(`−${ruestung} Rüstung`);
  let n = Math.max(1, schadenWurf + ang.schadenBonus - ruestung);
  if (ang.schadensart === 'schnitt' && ziel.ruestung <= 0) {
    n *= 2;
    t.push('×2 Schnitt ohne Rüstung');
  }
  for (const art of [ang.schadensart, ang.element]) {
    if (!art) continue;
    if (ziel.schwaechen?.includes(art)) {
      n *= 2;
      t.push(`×2 schwach gegen ${ELEMENTE[art]}`);
    } else if (ziel.resistenzen?.includes(art)) {
      n = Math.max(1, Math.floor(n / 2));
      t.push(`halbiert, resistent gegen ${ELEMENTE[art]}`);
    }
  }
  if (kritisch) t.push('×2 kritisch');
  return { schaden: kritisch ? n * 2 : n, text: t.join(' ') };
}

/** Heilmenge eines Heil-Skills: Würfel + Bonus + Stat/3. */
export function skillHeilMenge(t: Teilnehmer, sk: Skill, wurf: number): number {
  if (sk.wirkung.typ !== 'heilen') return 0;
  return wurf + sk.wirkung.bonus + Math.floor((t.werte?.[sk.wirkung.stat] ?? 0) / BALANCE.schadenStatTeiler);
}

/** Heilmenge: W6 + Stat/3. */
export function heilMenge(a: Teilnehmer, wurf: number): number {
  return wurf + Math.floor((a.heilt?.statWert ?? 0) / BALANCE.schadenStatTeiler);
}

/** Leben des Charakters nach dem Kampf (wer am Boden lag, steht mit dem Mindestwert auf). */
export function lebenNachKampf(s: KampfStand, charakterId: string): number | undefined {
  const t = s.teilnehmer.find((x) => x.charakterId === charakterId);
  if (!t) return undefined;
  return Math.max(BALANCE.lebenNachKampfMin, t.leben);
}

/** Trefferchance in Prozent (für die Anzeige). */
export function trefferChance(a: Teilnehmer, ziel: Teilnehmer, ang: AngriffWerte = a.angriff): number {
  const bonus = mitZustand(a, ang).bonus;
  let n = 0;
  for (let w = 1; w <= 20; w++) if (w === 20 || (w !== 1 && w + bonus >= ziel.verteidigung)) n++;
  return n * 5;
}
