import { BALANCE, STATS } from '../data/balance';
import { klasseNachId, KLASSEN } from '../data/klassen';
import { volkNachId, VOELKER } from '../data/voelker';
import type { Charakter, EffektDauer, Geschlecht, KlasseId, StatId, VolkId } from './typen';

// Rechenregeln für Charakterwerte (docs/KONZEPT.md Abschnitte 3.3, 10, 16, 25).
// Gesamt = Grundwert + Volk + Klasse + Skillpunkte + dauerhafte Boni + temporäre Effekte.

export type Werte = Record<StatId, number>;
export const STAT_IDS: StatId[] = STATS.map((s) => s.id);

function leer(wert = 0): Werte {
  return Object.fromEntries(STAT_IDS.map((s) => [s, wert])) as Werte;
}
function addiere(a: Werte, b: Partial<Record<StatId, number>> | undefined): Werte {
  const r = { ...a };
  for (const s of STAT_IDS) r[s] += b?.[s] ?? 0;
  return r;
}

/** Werte aus Grundwert, Volk (inkl. freiem Bonus) und Klasse, vor den Skillpunkten. */
export function basisWerte(volk: VolkId | undefined, klasse: KlasseId | undefined, freierBonus?: StatId): Werte {
  let w = leer(BALANCE.grundwert);
  const v = volkNachId(volk);
  w = addiere(w, v?.boni);
  if (v?.freierBonus && freierBonus) w[freierBonus] += v.freierBonus;
  w = addiere(w, klasseNachId(klasse)?.boni);
  return w;
}

/** Werte ohne temporäre Effekte. */
export function grundWerte(c: Charakter): Werte {
  return addiere(addiere(basisWerte(c.volk, c.klasse, c.freierBonus), c.punkte), c.boni);
}

/** Summe der aktiven temporären Effekte je Stat. */
export function effektSumme(c: Charakter): Werte {
  let w = leer();
  for (const e of c.effekte ?? []) if (!e.abgelaufen) w = addiere(w, { [e.stat]: e.wert });
  return w;
}

/** Werte, mit denen gewürfelt wird (inkl. temporärer Effekte, nie unter dem Minimum). */
export function gesamtWerte(c: Charakter): Werte {
  const g = addiere(grundWerte(c), effektSumme(c));
  for (const s of STAT_IDS) g[s] = Math.max(BALANCE.minWert, g[s]);
  return g;
}

export interface Abgeleitet {
  leben: number;
  mana: number;
  bewegung: number;
}

export function abgeleitet(c: Pick<Charakter, 'klasse'>, w: Werte): Abgeleitet {
  const k = klasseNachId(c.klasse);
  const leben = (k?.leben ?? 8) + w.ausdauer * BALANCE.lebenProAusdauer;
  const mana = k && k.mana > 0 ? k.mana + Math.max(w.intelligenz, w.glauben) * BALANCE.manaProStat : 0;
  const bewegung = BALANCE.bewegungBasis + Math.round(w.ausdauer / 3);
  return { leben, mana, bewegung };
}

// ---------- Level und EP ----------

/** EP, die man für den Aufstieg von `level` auf `level + 1` braucht (100, 150, 200 …). */
export function epFuerAufstieg(level: number): number {
  return BALANCE.epErstesLevel + (level - 1) * BALANCE.epSchritt;
}

/** Level aus den gesammelten EP (EP werden über alle Level aufsummiert). */
export function levelAusEp(ep: number): { level: number; imLevel: number; bisNaechstes: number } {
  let level = 1;
  let rest = Math.max(0, ep);
  while (rest >= epFuerAufstieg(level)) {
    rest -= epFuerAufstieg(level);
    level++;
  }
  return { level, imLevel: rest, bisNaechstes: epFuerAufstieg(level) };
}

/** EP-Gutschrift mit Volksbonus (Mensch +10 %). */
export function epGutschrift(volk: VolkId | undefined, ep: number): number {
  return volk === 'mensch' && ep > 0 ? Math.round(ep * 1.1) : ep;
}

// ---------- Skillpunkte ----------

export function punkteGesamt(level: number): number {
  return BALANCE.startpunkte + (Math.max(1, level) - 1) * BALANCE.punkteProLevel;
}
export function punkteVerteilt(c: Pick<Charakter, 'punkte'>): number {
  return STAT_IDS.reduce((s, id) => s + (c.punkte?.[id] ?? 0), 0);
}
export function punkteUebrig(c: Pick<Charakter, 'punkte' | 'level'>): number {
  return punkteGesamt(c.level) - punkteVerteilt(c);
}

/** Darf ein Punkt auf diesen Stat? Auf Level 1 gilt die Obergrenze maxStart. */
export function kannErhoehen(c: Charakter, stat: StatId): boolean {
  if (punkteUebrig(c) <= 0) return false;
  if (c.level <= 1 && grundWerte(c)[stat] + 1 > BALANCE.maxStart) return false;
  return true;
}
/** Darf ein selbst verteilter Punkt zurückgenommen werden? */
export function kannSenken(c: Charakter, stat: StatId): boolean {
  return (c.punkte?.[stat] ?? 0) > 0 && grundWerte(c)[stat] - 1 >= BALANCE.minWert;
}

export function punktAendern(c: Charakter, stat: StatId, delta: 1 | -1): Charakter {
  if (delta === 1 && !kannErhoehen(c, stat)) return c;
  if (delta === -1 && !kannSenken(c, stat)) return c;
  return { ...c, punkte: { ...c.punkte, [stat]: (c.punkte?.[stat] ?? 0) + delta } };
}

/** Nach Volk- oder Klassenwechsel: Punkte so weit zurücknehmen, dass maxStart eingehalten wird. */
export function punkteKappen(c: Charakter): Charakter {
  if (c.level > 1) return c;
  const punkte = { ...c.punkte };
  const basis = addiere(basisWerte(c.volk, c.klasse, c.freierBonus), c.boni);
  for (const s of STAT_IDS) {
    const erlaubt = Math.max(0, BALANCE.maxStart - basis[s]);
    if ((punkte[s] ?? 0) > erlaubt) punkte[s] = erlaubt;
  }
  return { ...c, punkte };
}

// ---------- Erstellung ----------

export interface Entwurf {
  volk?: VolkId;
  geschlecht?: Geschlecht;
  klasse?: KlasseId;
  freierBonus?: StatId;
  name: string;
}

/** Fehlende Angaben in Reihenfolge der Erstellung (leer = fertig). */
export function erstellungFehlt(c: Charakter): string[] {
  const f: string[] = [];
  if (!c.volk) f.push('Volk');
  if (!c.geschlecht) f.push('Geschlecht');
  if (!c.klasse) f.push('Klasse');
  if (volkNachId(c.volk)?.freierBonus && !c.freierBonus) f.push('freier Bonus');
  if (!c.name.trim()) f.push('Name');
  return f;
}

export function istFertig(c: Charakter): boolean {
  return erstellungFehlt(c).length === 0;
}

// ---------- Effekte ----------

/** Beendet alle Effekte einer Dauer (z. B. nach dem nächsten Kampf). „rast“ beendet auch „naechsterKampf“ nicht. */
export function effekteBeenden(c: Charakter, dauer: EffektDauer): Charakter {
  if (!c.effekte?.some((e) => !e.abgelaufen && e.dauer === dauer)) return c;
  return { ...c, effekte: c.effekte.map((e) => (e.dauer === dauer && !e.abgelaufen ? { ...e, abgelaufen: true as const } : e)) };
}

// ---------- Schnellanlage (Testmodus) ----------

/** Zufälliges Volk, Geschlecht und Klasse, Punkte auf die Haupt-Stats. `zufall` liefert Werte in [0, 1). */
export function schnellanlage(c: Charakter, zufall: () => number = Math.random): Charakter {
  const pick = <T,>(liste: T[]) => liste[Math.floor(zufall() * liste.length)];
  const volk = pick(VOELKER);
  const klasse = pick(KLASSEN);
  let neu: Charakter = {
    ...c,
    volk: volk.id,
    geschlecht: pick(['m', 'w'] as Geschlecht[]),
    klasse: klasse.id,
    freierBonus: volk.freierBonus ? klasse.haupt[0] : undefined,
    punkte: {},
  };
  // Punkte reihum: erst Haupt-Stats, dann Ausdauer, dann der Rest
  const reihenfolge: StatId[] = [...klasse.haupt, 'ausdauer', ...STAT_IDS];
  let i = 0;
  let schutz = 0;
  while (punkteUebrig(neu) > 0 && schutz++ < 200) {
    const stat = reihenfolge[i++ % reihenfolge.length];
    neu = punktAendern(neu, stat, 1);
  }
  return neu;
}
