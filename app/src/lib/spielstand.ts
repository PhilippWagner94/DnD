import type { Mission, Szene } from '../data/missionen/typen';
import { merkerSetzen, szenenText } from './mission';
import { istNeuer } from './merge';
import type { Aktionswunsch, ErzaehlEintrag, Folge, ProbeAnfrage, Spielstand, StatId, Wurf } from './typen';

// Erkundung (docs/KONZEPT.md Abschnitte 5, 8, 11): Die Spielleitung gibt Szenen frei, erzählt, beantwortet
// Aktionswünsche und fordert Proben an. Spielstand: dnd/missionen/<id>/spiel.json (nur Spielleitung schreibt).

export const AKTIONEN: { art: Aktionswunsch['art']; name: string; symbol: string }[] = [
  { art: 'untersuchen', name: 'Untersuchen', symbol: '🔍' },
  { art: 'sprechen', name: 'Sprechen', symbol: '💬' },
  { art: 'benutzen', name: 'Benutzen', symbol: '✋' },
  { art: 'gehen', name: 'Gehen nach …', symbol: '🚶' },
  { art: 'frei', name: 'Etwas anderes', symbol: '✨' },
  { art: 'nachricht', name: 'Nachricht / Frage', symbol: '✉️' },
];

function szeneEintrag(s: Szene, id: string, zeit: string, merker?: string[]): ErzaehlEintrag {
  return { id, zeit, art: 'szene', text: szenenText(s, merker), szeneId: s.id };
}

/** Startet die Mission mit der Startszene. */
export function neuerSpielstand(m: Mission, von: string, id: () => string, jetzt = new Date(), istTest?: boolean): Spielstand {
  const start = m.szenen.find((s) => s.id === m.startSzene)!;
  const zeit = jetzt.toISOString();
  return {
    format: 'dnd-spiel',
    version: 1,
    id: m.id,
    geaendert: zeit,
    geaendertVon: von,
    missionId: m.id,
    szeneId: start.id,
    verlauf: [start.id],
    erzaehlung: [szeneEintrag(start, id(), zeit)],
    anfragen: [],
    erledigt: [],
    start: zeit,
    istTest: istTest || undefined,
  };
}

function stempel(s: Spielstand, von: string, jetzt: Date): Spielstand {
  return { ...s, geaendert: jetzt.toISOString(), geaendertVon: von };
}

/** Szene für alle freigeben (auch zurückspringen ist erlaubt). Offene Proben der alten Szene werden geschlossen. */
export function szeneFreigeben(s: Spielstand, m: Mission, szeneId: string, von: string, id: string, jetzt = new Date()): Spielstand {
  const szene = m.szenen.find((x) => x.id === szeneId);
  if (!szene) throw new Error(`Szene ${szeneId} gibt es nicht.`);
  if (s.szeneId === szeneId) return s;
  // Der gewählte Weg kann selbst ein Merker sein (z. B. „Der Pakt gelingt“)
  const m0 = m.szenen.find((x) => x.id === s.szeneId)?.wahl?.find((w) => w.ziel === szeneId)?.merker;
  if (m0) s = merkerSetzen(s, m0, von, jetzt);
  return stempel(
    {
      ...s,
      szeneId,
      verlauf: [...s.verlauf, szeneId],
      erzaehlung: [...s.erzaehlung, szeneEintrag(szene, id, jetzt.toISOString(), s.merker)],
      anfragen: s.anfragen.map((a) => (a.geschlossen ? a : { ...a, geschlossen: true as const })),
    },
    von,
    jetzt,
  );
}

/** Text der Spielleitung an alle oder geflüstert an einzelne. */
export function erzaehlen(s: Spielstand, text: string, an: string[], von: string, id: string, jetzt = new Date(), art: ErzaehlEintrag['art'] = 'text', wunschId?: string): Spielstand {
  const t = text.trim();
  if (!t) return s;
  const e: ErzaehlEintrag = { id, zeit: jetzt.toISOString(), art, text: t };
  if (an.length) e.an = an;
  if (wunschId) e.wunschId = wunschId;
  const erledigt = wunschId && !s.erledigt.includes(wunschId) ? [...s.erledigt, wunschId] : s.erledigt;
  return stempel({ ...s, erzaehlung: [...s.erzaehlung, e], erledigt }, von, jetzt);
}

export function wunschErledigen(s: Spielstand, wunschId: string, von: string, jetzt = new Date()): Spielstand {
  if (s.erledigt.includes(wunschId)) return s;
  return stempel({ ...s, erledigt: [...s.erledigt, wunschId] }, von, jetzt);
}

export function probeAnfordern(
  s: Spielstand,
  p: { stat: StatId; schwierigkeit: number; anlass: string; an: string[]; folgen?: Folge[] },
  von: string,
  id: string,
  jetzt = new Date(),
): Spielstand {
  const a: ProbeAnfrage = { id, zeit: jetzt.toISOString(), stat: p.stat, schwierigkeit: p.schwierigkeit, anlass: p.anlass.trim() || 'Probe', an: p.an, ...(p.folgen?.length ? { folgen: p.folgen } : {}) };
  return stempel({ ...s, anfragen: [...s.anfragen, a] }, von, jetzt);
}

export function anfrageSchliessen(s: Spielstand, anfrageId: string, von: string, jetzt = new Date()): Spielstand {
  return stempel({ ...s, anfragen: s.anfragen.map((a) => (a.id === anfrageId ? { ...a, geschlossen: true as const } : a)) }, von, jetzt);
}

/** Zwei Fassungen zusammenführen: neuere gewinnt, Erzählung/Anfragen/Erledigt als Vereinigung. */
export function spielstandZusammenfuehren(a: Spielstand | null, b: Spielstand | null): Spielstand | null {
  if (!a) return b;
  if (!b) return a;
  // anderer Durchgang der Mission: nicht mischen, der spätere gilt
  if ((a.start ?? '') !== (b.start ?? '')) return (a.start ?? '') > (b.start ?? '') ? a : b;
  const neuer = istNeuer(b, a) ? b : a;
  const vereint = <T extends { id: string; zeit: string }>(x: T[], y: T[], besser = (p: T, _q: T) => p) => {
    const m = new Map<string, T>();
    for (const e of [...x, ...y]) m.set(e.id, m.has(e.id) ? besser(m.get(e.id)!, e) : e);
    return [...m.values()].sort((p, q) => p.zeit.localeCompare(q.zeit) || p.id.localeCompare(q.id));
  };
  return {
    ...neuer,
    erzaehlung: vereint(a.erzaehlung, b.erzaehlung),
    anfragen: vereint(a.anfragen, b.anfragen, (p, q) => (p.geschlossen ? p : q)),
    erledigt: [...new Set([...a.erledigt, ...b.erledigt])],
    ...(a.merker || b.merker ? { merker: [...new Set([...(a.merker ?? []), ...(b.merker ?? [])])] } : {}),
    ...(a.folgenErledigt || b.folgenErledigt ? { folgenErledigt: [...new Set([...(a.folgenErledigt ?? []), ...(b.folgenErledigt ?? [])])] } : {}),
  };
}

export function istSpielstand(x: unknown): x is Spielstand {
  return !!x && typeof x === 'object' && (x as Spielstand).format === 'dnd-spiel';
}

/** Erzählung, die diese Figur sieht (Spielleitung sieht alles). */
export function sichtbareErzaehlung(s: Spielstand | null, wer: string | 'spielleitung'): ErzaehlEintrag[] {
  if (!s) return [];
  return s.erzaehlung.filter((e) => wer === 'spielleitung' || !e.an?.length || e.an.includes(wer));
}

/** Offene Probe-Anfragen für diese Figur, die sie noch nicht gewürfelt hat. */
export function offeneAnfragen(s: Spielstand | null, wer: string, wuerfe: Wurf[]): ProbeAnfrage[] {
  if (!s) return [];
  const gewuerfelt = new Set(wuerfe.filter((w) => w.wer === wer && w.anfrageId).map((w) => w.anfrageId));
  return s.anfragen.filter((a) => !a.geschlossen && (!a.an.length || a.an.includes(wer)) && !gewuerfelt.has(a.id));
}

/** Ergebnisse zu einer Anfrage (für die Spielleitung). */
export function anfrageErgebnisse(a: ProbeAnfrage, wuerfe: Wurf[]): Wurf[] {
  return wuerfe.filter((w) => w.anfrageId === a.id);
}

/** Noch nicht erledigte Aktionswünsche, älteste zuerst. */
export function offeneWuensche(wuensche: Aktionswunsch[], s: Spielstand | null): Aktionswunsch[] {
  const erledigt = new Set(s?.erledigt ?? []);
  return wuensche.filter((w) => !erledigt.has(w.id)).sort((a, b) => a.zeit.localeCompare(b.zeit));
}

/** Eigene Wünsche mit Antwort (für die Spieler-Ansicht). */
export function eigeneWuensche(wuensche: Aktionswunsch[], s: Spielstand | null, wer: string): { wunsch: Aktionswunsch; antwort?: ErzaehlEintrag; erledigt: boolean }[] {
  return wuensche
    .filter((w) => w.wer === wer)
    .sort((a, b) => b.zeit.localeCompare(a.zeit))
    .map((w) => ({ wunsch: w, antwort: s?.erzaehlung.find((e) => e.wunschId === w.id), erledigt: !!s?.erledigt.includes(w.id) }));
}

/** Aktionswunsch anlegen. */
export function wunschErstellen(
  e: Omit<Aktionswunsch, 'id' | 'zeit' | 'text'> & { text: string },
  id: string,
  jetzt = new Date(),
): Aktionswunsch {
  const text = e.text.trim();
  if (!text) throw new Error('Bitte kurz beschreiben, was du tun möchtest.');
  return { ...e, id, zeit: jetzt.toISOString(), text };
}

/** Wünsche als Vereinigung (nur anhängen). */
export function wuenscheZusammenfuehren(a: Aktionswunsch[], b: Aktionswunsch[]): Aktionswunsch[] {
  const m = new Map<string, Aktionswunsch>();
  for (const w of [...a, ...b]) if (!m.has(w.id)) m.set(w.id, w);
  return [...m.values()].sort((x, y) => x.zeit.localeCompare(y.zeit) || x.id.localeCompare(y.id));
}
