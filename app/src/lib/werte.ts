import { BALANCE, STATS } from '../data/balance';
import { ausruestungBoni, bewegungsMod, gelernteSkills, passivSumme } from './ausruestung';
import { geltendeBelohnungen } from './neustart';
import { klasseNachId, KLASSEN, type Klasse } from '../data/klassen';
import { volkNachId, VOELKER } from '../data/voelker';
import type { Charakter, Effekt, EffektDauer, Geschlecht, KlasseId, StatId, VolkId } from './typen';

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

/** Dauerhafte Stat-Boni aus Belohnungen der Spielleitung (KONZEPT Abschnitt 25). */
function belohnungsBoni(c: Charakter): Werte {
  let w = leer();
  for (const b of geltendeBelohnungen(c)) if (b.art === 'stat' && b.stat && (b.dauer ?? 'dauerhaft') === 'dauerhaft') w = addiere(w, { [b.stat]: b.wert ?? 0 });
  return w;
}

/** Werte ohne temporäre Effekte. */
export function grundWerte(c: Charakter): Werte {
  return addiere(addiere(addiere(basisWerte(c.volk, c.klasse, c.freierBonus), c.punkte), c.boni), belohnungsBoni(c));
}

/** Temporäre Effekte: eigene Effekte plus zeitlich begrenzte Stat-Belohnungen; abgelaufene zählen nicht. */
export function aktiveEffekte(c: Charakter): Effekt[] {
  const abgelaufen = new Set((c.effekte ?? []).filter((e) => e.abgelaufen).map((e) => e.id));
  const ausBelohnung: Effekt[] = geltendeBelohnungen(c)
    .filter((b) => b.art === 'stat' && b.stat && b.dauer && b.dauer !== 'dauerhaft')
    .map((b) => ({ id: b.id, stat: b.stat!, wert: b.wert ?? 0, dauer: b.dauer as EffektDauer, grund: b.grund, zeit: b.zeit }));
  return [...(c.effekte ?? []), ...ausBelohnung].filter((e) => !e.abgelaufen && !abgelaufen.has(e.id));
}

/** Summe der aktiven temporären Effekte je Stat. */
export function effektSumme(c: Charakter): Werte {
  let w = leer();
  for (const e of aktiveEffekte(c)) w = addiere(w, { [e.stat]: e.wert });
  return w;
}

/** Werte, mit denen gewürfelt wird (inkl. temporärer Effekte, nie unter dem Minimum). */
/** Dauerhafte Boni aus passiven Klassen-Skills. */
export function skillBoni(c: Pick<Charakter, 'skills' | 'klasse'>): Partial<Werte> {
  const b: Partial<Werte> = {};
  for (const s of gelernteSkills(c)) if (s.wirkung.typ === 'passiv') for (const [k, v] of Object.entries(s.wirkung.werte ?? {})) b[k as StatId] = (b[k as StatId] ?? 0) + (v ?? 0);
  return b;
}

export function gesamtWerte(c: Charakter): Werte {
  const g = addiere(addiere(addiere(grundWerte(c), effektSumme(c)), skillBoni(c)), ausruestungBoni(c));
  for (const s of STAT_IDS) g[s] = Math.max(BALANCE.minWert, g[s]);
  return g;
}

export interface Abgeleitet {
  leben: number;
  mana: number;
  bewegung: number;
}

function manaStat(k: Klasse, w: Werte): StatId {
  return k.manaStat ?? (w.glauben > w.intelligenz ? 'glauben' : 'intelligenz');
}

/** Rechenweg fürs Mana, z. B. „10 (Magier) + 2 × 7 (Intelligenz)“; undefined = Klasse ohne Mana. */
export function manaRechnung(c: Pick<Charakter, 'klasse' | 'skills'>, w: Werte): string | undefined {
  const k = klasseNachId(c.klasse);
  if (!k?.mana) return undefined;
  const stat = manaStat(k, w);
  const skills = passivSumme(c, 'mana');
  return `${k.mana} (${k.name}) + ${BALANCE.manaProStat} × ${w[stat]} (${STATS.find((s) => s.id === stat)?.name})${skills ? ` + ${skills} (Skills)` : ''}`;
}

export function abgeleitet(c: Charakter, w: Werte): Abgeleitet {
  const k = klasseNachId(c.klasse);
  const leben = (k?.leben ?? 8) + w.ausdauer * BALANCE.lebenProAusdauer + passivSumme(c, 'leben');
  const mana = k && k.mana > 0 ? k.mana + w[manaStat(k, w)] * BALANCE.manaProStat + passivSumme(c, 'mana') : 0;
  const bewegung = Math.max(1, BALANCE.bewegungBasis + Math.round(w.ausdauer / 3) + bewegungsMod(c));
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

/** Alle EP: eigene plus Belohnungen (mit Volksbonus). */
export function gesamtEp(c: Pick<Charakter, 'ep' | 'belohnungen' | 'volk'>): number {
  return c.ep + geltendeBelohnungen(c).reduce((s, b) => s + (b.art === 'ep' ? epGutschrift(c.volk, b.wert ?? 0) : 0), 0);
}

/** Aktuelles Level aus den EP (nie unter dem gespeicherten Level). */
export function stufe(c: Pick<Charakter, 'ep' | 'belohnungen' | 'volk' | 'level'>): number {
  return Math.max(c.level, levelAusEp(gesamtEp(c)).level);
}

/** Inventar inklusive geschenkter Gegenstände. */
export function inventarListe(c: Charakter): string[] {
  return [...(c.inventar ?? []), ...geltendeBelohnungen(c).filter((b) => b.art === 'gegenstand' && b.gegenstand).map((b) => b.gegenstand!)];
}

// ---------- Skillpunkte ----------

export function punkteGesamt(level: number): number {
  return BALANCE.startpunkte + (Math.max(1, level) - 1) * BALANCE.punkteProLevel;
}
export function punkteVerteilt(c: Pick<Charakter, 'punkte'>): number {
  return STAT_IDS.reduce((s, id) => s + (c.punkte?.[id] ?? 0), 0);
}
export function punkteUebrig(c: Pick<Charakter, 'punkte' | 'level' | 'ep' | 'belohnungen' | 'volk'>): number {
  return punkteGesamt(stufe(c)) - punkteVerteilt(c);
}

/** Darf ein Punkt auf diesen Stat? Auf Level 1 gilt die Obergrenze maxStart. */
export function kannErhoehen(c: Charakter, stat: StatId): boolean {
  if (punkteUebrig(c) <= 0) return false;
  if (stufe(c) <= 1 && grundWerte(c)[stat] + 1 > BALANCE.maxStart) return false;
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
  if (stufe(c) > 1) return c;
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

/** Beendet alle Effekte einer Dauer (z. B. nach dem nächsten Kampf), auch zeitlich begrenzte Belohnungen. */
export function effekteBeenden(c: Charakter, dauer: EffektDauer): Charakter {
  const ende = aktiveEffekte(c).filter((e) => e.dauer === dauer);
  if (!ende.length) return c;
  const ids = new Set(ende.map((e) => e.id));
  const eigene = (c.effekte ?? []).map((e) => (ids.has(e.id) ? { ...e, abgelaufen: true as const } : e));
  const vorhanden = new Set(eigene.map((e) => e.id));
  const grabsteine = ende.filter((e) => !vorhanden.has(e.id)).map((e) => ({ ...e, abgelaufen: true as const }));
  return { ...c, effekte: [...eigene, ...grabsteine] };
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
