import type { Aktionswunsch, ErzaehlEintrag, ProbeAnfrage, Spielstand, Wurf } from './typen';
import { offeneAnfragen, offeneWuensche } from './spielstand';
import type { Charakter } from './typen';
import { nachrichtenAn, offeneHilfen } from './team';

// Was zwischen Spielleitung und einem Spieler direkt passiert (Wünsche, Geflüstertes, Antworten, Proben).
// Es ploppt kurz auf (Spielleitung: im Pult; Spieler: auf der Karte) und steht dauerhaft im Team-Tab beim Mitglied.

export interface Hinweis {
  id: string;
  zeit: string;
  titel: string;
  text: string;
  /** wohin „Ansehen“ führt */
  ziel: string;
}

/** Neue Dinge für die Spielleitung: offene Aktionswünsche. */
export function hinweiseSpielleitung(wuensche: Aktionswunsch[], s: Spielstand | null): Hinweis[] {
  return offeneWuensche(wuensche, s).map((w) => ({ id: `w:${w.id}`, zeit: w.zeit, titel: `✋ ${w.name} möchte …`, text: w.text, ziel: '/leitung' }));
}

/** Neue Dinge für einen Spieler: Geflüstertes, Antworten auf eigene Wünsche, angeforderte Proben. */
export function hinweiseSpieler(s: Spielstand | null, wer: string, wuensche: Aktionswunsch[], wuerfe: Wurf[]): Hinweis[] {
  if (!s) return [];
  const meine = new Set(wuensche.filter((w) => w.wer === wer).map((w) => w.id));
  const r: Hinweis[] = [];
  for (const e of s.erzaehlung) {
    if (e.an?.includes(wer)) r.push({ id: `e:${e.id}`, zeit: e.zeit, titel: '🤫 Nur für dich', text: e.text, ziel: '/spielfeld' });
    else if (e.wunschId && meine.has(e.wunschId)) r.push({ id: `e:${e.id}`, zeit: e.zeit, titel: '↳ Antwort der Spielleitung', text: e.text, ziel: '/spielfeld' });
  }
  for (const a of offeneAnfragen(s, wer, wuerfe)) r.push({ id: `a:${a.id}`, zeit: a.zeit, titel: '🎲 Probe angefordert', text: a.anlass, ziel: '/spielfeld' });
  return r.sort((a, b) => a.zeit.localeCompare(b.zeit));
}

export interface PrivatEintrag {
  zeit: string;
  art: 'wunsch' | 'antwort' | 'gefluestert' | 'probe';
  text: string;
}

/** Alles „unter vier Augen“ mit diesem Mitglied (für den Team-Tab), neueste zuerst. */
export function privatVerlauf(s: Spielstand | null, wer: string, wuensche: Aktionswunsch[]): PrivatEintrag[] {
  if (!s) return [];
  const r: PrivatEintrag[] = [];
  const meine = wuensche.filter((w) => w.wer === wer && w.missionId === s.missionId);
  const ids = new Set(meine.map((w) => w.id));
  for (const w of meine) r.push({ zeit: w.zeit, art: 'wunsch', text: w.text });
  for (const e of s.erzaehlung as ErzaehlEintrag[]) {
    if (e.wunschId && ids.has(e.wunschId)) r.push({ zeit: e.zeit, art: 'antwort', text: e.text });
    else if (e.an?.includes(wer)) r.push({ zeit: e.zeit, art: 'gefluestert', text: e.text });
  }
  for (const a of s.anfragen as ProbeAnfrage[]) if (a.an.includes(wer)) r.push({ zeit: a.zeit, art: 'probe', text: a.anlass });
  return r.sort((a, b) => b.zeit.localeCompare(a.zeit));
}

/** Private Nachrichten von Mitspielern (ploppen auf, „Ansehen“ führt ins Team). */
export function hinweiseNachrichten(wer: string, alle: Charakter[]): Hinweis[] {
  const r = nachrichtenAn(wer, alle).map((n) => ({ id: `n:${n.id}`, zeit: n.zeit, titel: `✉️ ${n.vonName} schreibt dir`, text: n.text, ziel: '/gruppe' }));
  const ich = alle.find((c) => c.id === wer);
  if (ich) for (const h of offeneHilfen(ich, alle)) r.push({ id: `h:${h.id}`, zeit: h.zeit, titel: `🤝 ${h.vonName} hilft dir`, text: 'Vorteil auf deine nächste Probe', ziel: '/spielfeld' });
  return r;
}
