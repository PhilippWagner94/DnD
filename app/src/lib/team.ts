import { BALANCE } from '../data/balance';
import { klasseNachId } from '../data/klassen';
import { geltendeBelohnungen } from './neustart';
import type { BelohnungEingabe } from './belohnung';
import type { Charakter, Geschenk, Hilfe, Nachricht } from './typen';
import { abgeleitet, epFuerAufstieg, gesamtEp, gesamtWerte, punkteGesamt, punkteVerteilt, STAT_IDS, stufe } from './werte';
import { gewaehlteSkills } from './ausruestung';

// Team-Tab: Nachrichten, Heilen außerhalb des Kampfes, Strafen und Löschen durch die Spielleitung.
// Grundsatz wie beim Handel: Jedes Handy schreibt nur den eigenen Charakter. Nachrichten und Heilungen stehen beim
// Absender, die Spielleitung hängt Strafen und Löschungen als Belohnungs-Eintrag an; das Handy des Besitzers rechnet nach.

export class TeamFehler extends Error {}

/** Gelöscht – auch wenn nur die Spielleitung es vermerkt hat und der Besitzer es noch nicht übernommen hat. */
export function istGeloescht(c: Charakter): boolean {
  return !!c.geloescht || !!c.belohnungen?.some((b) => b.art === 'loeschung');
}

export function nachrichtSenden(c: Charakter, an: string, text: string, id: string, jetzt = new Date()): Charakter {
  const t = text.trim();
  if (!t) throw new TeamFehler('Bitte eine Nachricht schreiben.');
  const n: Nachricht = { id, zeit: jetzt.toISOString(), an, text: t.slice(0, 500) };
  return { ...c, nachrichten: [...(c.nachrichten ?? []), n] };
}

export interface ChatZeile extends Nachricht {
  von: string;
  ich: boolean;
}

/** Unterhaltung zwischen zwei Charakteren, älteste zuerst. */
export function unterhaltung(ich: Charakter, er: Charakter): ChatZeile[] {
  const a = (ich.nachrichten ?? []).filter((n) => n.an === er.id).map((n) => ({ ...n, von: ich.id, ich: true }));
  const b = (er.nachrichten ?? []).filter((n) => n.an === ich.id).map((n) => ({ ...n, von: er.id, ich: false }));
  return [...a, ...b].sort((x, y) => x.zeit.localeCompare(y.zeit));
}

/** Nachrichten anderer an diesen Charakter (für Hinweise). */
export function nachrichtenAn(wer: string, alle: Charakter[]): (Nachricht & { vonName: string })[] {
  return alle
    .filter((c) => c.id !== wer && !istGeloescht(c))
    .flatMap((c) => (c.nachrichten ?? []).filter((n) => n.an === wer).map((n) => ({ ...n, vonName: c.name })));
}

// ---------- Heilen außerhalb des Kampfes ----------

export function kannHeilen(c: Charakter): boolean {
  return !!klasseNachId(c.klasse)?.heilt;
}

/** Heilmenge außerhalb des Kampfes: W6 + Stat/3 (wie im Kampf). */
export function heilMengeAusserhalb(c: Charakter, wurf: number): number {
  const stat = klasseNachId(c.klasse)?.heilt;
  return stat ? wurf + Math.floor(gesamtWerte(c)[stat] / BALANCE.schadenStatTeiler) : 0;
}

/** Heilen vermerken: einmal pro Szene, Ziel muss verletzt sein. */
export function heilen(c: Charakter, ziel: Charakter, wurf: number, szene: string, id: string, jetzt = new Date()): { c: Charakter; menge: number } {
  if (!kannHeilen(c)) throw new TeamFehler('Nur Heiler können außerhalb des Kampfes heilen.');
  if (c.geheiltIn === szene) throw new TeamFehler('Du hast in dieser Szene schon geheilt.');
  const max = abgeleitet(ziel, gesamtWerte(ziel)).leben;
  const vorher = Math.min(ziel.leben ?? max, max);
  if (vorher >= max) throw new TeamFehler(`${ziel.name} ist unverletzt.`);
  const menge = Math.min(max - vorher, heilMengeAusserhalb(c, wurf));
  if (ziel.id === c.id) return { c: { ...c, leben: vorher + menge, geheiltIn: szene }, menge };
  const g: Geschenk = { id, zeit: jetzt.toISOString(), an: ziel.id, gegenstand: '', leben: menge };
  return { c: { ...c, geheiltIn: szene, geschenke: [...(c.geschenke ?? []), g] }, menge };
}

/** Leben-Einträge (Heilung von Mitspielern, Schaden/Heilung der Spielleitung) aufs Leben anrechnen – je Eintrag einmal. */
export function lebenAnrechnen(c: Charakter): Charakter {
  const offen = geltendeBelohnungen(c).filter((b) => b.art === 'leben' && !c.lebenAngerechnet?.includes(b.id));
  if (!offen.length) return c;
  const max = abgeleitet(c, gesamtWerte(c)).leben;
  let leben = Math.min(c.leben ?? max, max);
  for (const b of offen) leben = Math.max(0, Math.min(max, leben + (b.wert ?? 0)));
  return { ...c, leben, lebenAngerechnet: [...(c.lebenAngerechnet ?? []), ...offen.map((b) => b.id)] };
}

// ---------- Strafen der Spielleitung ----------

/** EP, die man braucht, um genau zu Beginn dieses Levels zu stehen. */
export function epBisLevel(level: number): number {
  let ep = 0;
  for (let l = 1; l < level; l++) ep += epFuerAufstieg(l);
  return ep;
}

/** Strafe „Level abziehen“ (n Level, nie unter Level 1) als EP-Abzug; null, wenn schon Level 1. */
export function levelAbzug(c: Charakter, n: number, grund?: string): BelohnungEingabe | null {
  const ziel = Math.max(1, stufe(c) - n);
  const diff = gesamtEp(c) - epBisLevel(ziel);
  if (diff <= 0) return null;
  return { art: 'ep', wert: -diff, grund: grund ?? (ziel === 1 ? 'Zurückgesetzt auf Level 1' : `Strafe: zurück auf Level ${ziel}`) };
}

/** Nach einem Abstieg: zu viele Skills und Skillpunkte zurücknehmen (macht das Handy des Besitzers). */
export function nachAbstiegKorrigieren(c: Charakter): Charakter {
  const lv = stufe(c);
  let neu = c;
  const gelernt = gewaehlteSkills(c).map((s) => s.id);
  const erlaubt = Math.max(0, lv - 1);
  if (gelernt.length > erlaubt) {
    const weg = new Set(gelernt.slice(erlaubt));
    neu = { ...neu, skills: (c.skills ?? []).filter((id) => !weg.has(id)) };
  }
  let zuViel = punkteVerteilt(neu) - punkteGesamt(lv);
  if (zuViel > 0) {
    const punkte = { ...neu.punkte };
    while (zuViel > 0) {
      const s = STAT_IDS.reduce((a, b) => ((punkte[b] ?? 0) > (punkte[a] ?? 0) ? b : a));
      if (!(punkte[s] ?? 0)) break;
      punkte[s] = (punkte[s] ?? 0) - 1;
      zuViel--;
    }
    neu = { ...neu, punkte };
  }
  return neu;
}

// ---------- Helfen: Vorteil auf die nächste Probe ----------

/** Helfen: einmal pro Szene, nicht sich selbst. Der andere bekommt Vorteil auf seine nächste Probe. */
export function helfen(c: Charakter, ziel: Charakter, szene: string, id: string, jetzt = new Date()): Charakter {
  if (c.id === ziel.id) throw new TeamFehler('Du kannst dir nicht selbst helfen.');
  if (c.hilfen?.some((h) => h.szene === szene)) throw new TeamFehler('Du hast in dieser Szene schon geholfen.');
  const h: Hilfe = { id, zeit: jetzt.toISOString(), an: ziel.id, szene };
  return { ...c, hilfen: [...(c.hilfen ?? []), h] };
}

export function hatGeholfen(c: Charakter, szene: string): boolean {
  return !!c.hilfen?.some((h) => h.szene === szene);
}

/** Noch nicht genutzte Hilfen anderer für diesen Charakter, älteste zuerst. */
export function offeneHilfen(ich: Charakter, alle: Charakter[]): (Hilfe & { vonName: string })[] {
  return alle
    .filter((c) => c.id !== ich.id && !istGeloescht(c))
    .flatMap((c) => (c.hilfen ?? []).filter((h) => h.an === ich.id && !ich.hilfeGenutzt?.includes(h.id)).map((h) => ({ ...h, vonName: c.name })))
    .sort((a, b) => a.zeit.localeCompare(b.zeit));
}

export function hilfeNutzen(c: Charakter, id: string): Charakter {
  if (c.hilfeGenutzt?.includes(id)) return c;
  return { ...c, hilfeGenutzt: [...(c.hilfeGenutzt ?? []), id] };
}
