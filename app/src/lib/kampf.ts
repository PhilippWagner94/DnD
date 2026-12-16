import { BALANCE } from '../data/balance';
import type { GegnerId } from '../data/bilder';
import { GEGNER_WERTE } from '../data/gegner';
import { klasseNachId } from '../data/klassen';
import type { GegnerGruppe } from '../data/missionen/typen';
import type { Charakter, StatId, WuerfelArt } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

// Kampf (KONZEPT Abschnitte 6, 15, 16, 18). Der Kampf ist ein Log von Ereignissen (dnd/missionen/<id>/kampf.json),
// an das alle nur anhängen. Der Stand wird daraus berechnet; ungültige Ereignisse (falscher Zug, zu weit) werden übergangen.
// So kann jedes Handy selbst ziehen, ohne dass zwei Fassungen sich überschreiben.

// ---------- Karte ----------

/** Feldtypen: . frei, , Schnee (kostet 2), # Fels, ~ Wasser, k Kisten (Deckung, nicht begehbar) */
export type Feld = '.' | ',' | '#' | '~' | 'k';

export interface Karte {
  breite: number;
  hoehe: number;
  /** zeilenweise, Länge breite × hoehe */
  felder: string;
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
export function karteErzeugen(seed: number, gelaende: 'normal' | 'schnee' = 'normal', breite = 8, hoehe = 10): Karte {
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
    const k = { breite, hoehe, felder: f.join('') };
    const weg = erreichbar(k, { x: 0, y: hoehe - 1 }, 999, []);
    if (weg.has(`${breite - 1},0`) && weg.has('0,0')) return k;
  }
  return { breite, hoehe, felder: '.'.repeat(breite * hoehe) };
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
  angriff: { name: string; wuerfel: WuerfelArt; reichweite: number; stat?: StatId; statWert: number; bonus: number; schadenBonus: number };
  heilt?: { stat: StatId; statWert: number };
}

/** Spielerfigur mit den aktuellen Werten (inkl. Boni und Effekte) für den Kampf. */
export function spielerTeilnehmer(c: Charakter, pos: { x: number; y: number }): Teilnehmer {
  const w = gesamtWerte(c);
  const abg = abgeleitet(c, w);
  const kl = klasseNachId(c.klasse)!;
  const stat = kl.angriff.stat;
  return {
    id: c.id,
    art: 'spieler',
    name: c.name,
    charakterId: c.id,
    istTest: c.istTest || undefined,
    ...pos,
    lebenMax: abg.leben,
    leben: Math.max(1, Math.min(c.leben ?? abg.leben, abg.leben)),
    verteidigung: BALANCE.verteidigungBasis + Math.floor(w.geschick / 2),
    ruestung: 0,
    bewegung: abg.bewegung,
    initiative: w.initiative,
    angriff: { name: kl.angriff.name, wuerfel: kl.angriff.wuerfel, reichweite: kl.angriff.reichweite, stat, statWert: w[stat], bonus: Math.floor(w[stat] / 2), schadenBonus: Math.floor(w[stat] / BALANCE.schadenStatTeiler) },
    heilt: kl.heilt ? { stat: kl.heilt, statWert: w[kl.heilt] } : undefined,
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
    angriff: { name: g.schadensart, wuerfel: g.schaden, reichweite: g.reichweite, statWert: 0, bonus: g.angriff, schadenBonus: g.schadenBonus },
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
export function aufstellen(k: Karte, spieler: Charakter[], gruppen: GegnerGruppe[]): Teilnehmer[] {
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
  for (const g of gruppen) for (let n = 1; n <= g.anzahl; n++) t.push(gegnerTeilnehmer(g.gegner, n, oben[i++ % oben.length]));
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
    | { art: 'angriff'; wer: string; ziel: string; wurf: number; gesamt: number; treffer: boolean; kritisch: boolean; schadenWurf: number; schaden: number }
    | { art: 'heilen'; wer: string; ziel: string; wurf: number; menge: number }
    | { art: 'leben'; wer: string; delta: number; grund?: string }
    | { art: 'zugEnde'; wer: string }
    | { art: 'ende'; ergebnis: 'sieg' | 'flucht' | 'niederlage'; ep: number }
  );

/** Ereignis ohne die Felder, die beim Anhängen ergänzt werden */
export type KampfEingabe = KampfEreignis extends infer E ? (E extends KampfEreignis ? Omit<E, 'id' | 'zeit' | 'von'> : never) : never;

export interface KampfLog {
  format: 'dnd-kampf';
  version: 1;
  ereignisse: KampfEreignis[];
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
  for (let i = 0; i < s.reihenfolge.length; i++) {
    s.zug++;
    if (s.zug >= s.reihenfolge.length) {
      s.zug = 0;
      s.runde++;
    }
    const t = amZug(s);
    if (t && lebt(t)) break;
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
    teilnehmer: start.teilnehmer.map((t) => ({ ...t })),
    reihenfolge: start.reihenfolge,
    initiative: start.initiative,
    runde: 1,
    zug: 0,
    bewegt: 0,
    aktion: false,
    verlauf: [`⚔️ ${start.titel}: Kampf beginnt.`],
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
        if (!aktiv || aktiv.id !== e.wer || s.aktion || !ziel || !lebt(ziel) || abstand(aktiv, ziel) > aktiv.angriff.reichweite) break;
        s.aktion = true;
        if (e.treffer) {
          ziel.leben = Math.max(0, ziel.leben - e.schaden);
          s.verlauf.push(`${aktiv.name} trifft ${ziel.name}${e.kritisch ? ' kritisch' : ''}: −${e.schaden} Leben${lebt(ziel) ? '' : ziel.art === 'gegner' ? ' – besiegt!' : ' – am Boden!'}`);
        } else {
          s.verlauf.push(`${aktiv.name} verfehlt ${ziel.name} (${e.gesamt}).`);
        }
        break;
      }
      case 'heilen': {
        const ziel = nach(e.ziel);
        if (!aktiv || aktiv.id !== e.wer || s.aktion || !aktiv.heilt || !ziel || ziel.art !== aktiv.art || abstand(aktiv, ziel) > 1) break;
        s.aktion = true;
        const vorher = ziel.leben;
        ziel.leben = Math.min(ziel.lebenMax, ziel.leben + e.menge);
        s.verlauf.push(`${aktiv.name} heilt ${ziel.name}: +${ziel.leben - vorher} Leben${vorher <= 0 ? ' – steht wieder auf!' : ''}`);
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
    if (jetzt && !lebt(jetzt) && s.teilnehmer.some(lebt)) weiter(s);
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
export function ziele(s: KampfStand, a: Teilnehmer): Teilnehmer[] {
  return s.teilnehmer.filter((t) => t.art !== a.art && lebt(t) && abstand(a, t) <= a.angriff.reichweite);
}

/** Mögliche Ziele zum Heilen (eigene Seite, Nachbarfeld oder man selbst). */
export function heilZiele(s: KampfStand, a: Teilnehmer): Teilnehmer[] {
  if (!a.heilt) return [];
  return s.teilnehmer.filter((t) => t.art === a.art && t.leben < t.lebenMax && abstand(a, t) <= 1);
}

/** Erreichbare Felder des Teilnehmers im aktuellen Zug. */
export function zugFelder(s: KampfStand, a: Teilnehmer): Map<string, number> {
  if (amZug(s)?.id !== a.id || s.ende) return new Map();
  return erreichbar(s.karte, a, a.bewegung - s.bewegt, s.teilnehmer.filter((t) => t.id !== a.id && lebt(t)));
}

/** Angriff auswerten: Treffer bei W20 + Bonus ≥ Verteidigung (20 immer, 1 nie); Schaden = Würfel + Bonus − Rüstung, mind. 1, kritisch doppelt. */
export function angriffAuswerten(a: Teilnehmer, ziel: Teilnehmer, wurf: number, schadenWurf: number): { gesamt: number; treffer: boolean; kritisch: boolean; schaden: number } {
  const gesamt = wurf + a.angriff.bonus;
  const kritisch = wurf === 20;
  const treffer = kritisch || (wurf !== 1 && gesamt >= ziel.verteidigung);
  const roh = Math.max(1, schadenWurf + a.angriff.schadenBonus - ziel.ruestung);
  return { gesamt, treffer, kritisch, schaden: treffer ? (kritisch ? roh * 2 : roh) : 0 };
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
export function trefferChance(a: Teilnehmer, ziel: Teilnehmer): number {
  let n = 0;
  for (let w = 1; w <= 20; w++) if (w === 20 || (w !== 1 && w + a.angriff.bonus >= ziel.verteidigung)) n++;
  return n * 5;
}
