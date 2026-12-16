import { describe, expect, it } from 'vitest';
import { SUDEKI } from '../data/missionen/sudeki';
import {
  anfrageErgebnisse,
  anfrageSchliessen,
  eigeneWuensche,
  erzaehlen,
  neuerSpielstand,
  offeneAnfragen,
  offeneWuensche,
  probeAnfordern,
  sichtbareErzaehlung,
  spielstandZusammenfuehren,
  szeneFreigeben,
  wunschErledigen,
  wunschErstellen,
  wuenscheZusammenfuehren,
} from './spielstand';
import type { Wurf } from './typen';

let n = 0;
const id = () => `e${++n}`;
const T = (s: number) => new Date(Date.UTC(2026, 11, 16, 19, 0, s));

describe('Szenen', () => {
  it('Mission startet mit der Startszene und ihrem Vorlesetext', () => {
    const s = neuerSpielstand(SUDEKI, 'g1', id, T(0));
    expect(s.szeneId).toBe('schiff');
    expect(s.verlauf).toEqual(['schiff']);
    expect(s.erzaehlung[0]).toMatchObject({ art: 'szene', szeneId: 'schiff' });
  });
  it('Freigeben hängt Szene und Vorlesetext an und schließt offene Proben', () => {
    let s = neuerSpielstand(SUDEKI, 'g1', id, T(0));
    s = probeAnfordern(s, { stat: 'wahrnehmung', schwierigkeit: 8, anlass: 'Umsehen', an: [] }, 'g1', 'p1', T(1));
    s = szeneFreigeben(s, SUDEKI, 'ankunft', 'g1', id(), T(2));
    expect(s.szeneId).toBe('ankunft');
    expect(s.verlauf).toEqual(['schiff', 'ankunft']);
    expect(s.erzaehlung.at(-1)?.text).toContain('letzten kleinen Hafen');
    expect(s.anfragen[0].geschlossen).toBe(true);
    expect(szeneFreigeben(s, SUDEKI, 'ankunft', 'g1', id(), T(3))).toBe(s);
    expect(() => szeneFreigeben(s, SUDEKI, 'gibtsnicht', 'g1', id())).toThrow();
  });
});

describe('Erzählung und Flüstern', () => {
  const s = erzaehlen(erzaehlen(neuerSpielstand(SUDEKI, 'g1', id, T(0)), 'Ein Möwenschrei.', [], 'g1', 'a', T(1)), 'Nur du siehst die Narbe.', ['c1'], 'g1', 'b', T(2));
  it('geflüsterte Texte sieht nur der Empfänger, die Spielleitung alles', () => {
    expect(sichtbareErzaehlung(s, 'c1').map((e) => e.id)).toContain('b');
    expect(sichtbareErzaehlung(s, 'c2').map((e) => e.id)).not.toContain('b');
    expect(sichtbareErzaehlung(s, 'spielleitung')).toHaveLength(3);
  });
  it('leerer Text ändert nichts', () => {
    expect(erzaehlen(s, '  ', [], 'g1', 'x')).toBe(s);
  });
});

describe('Proben anfordern', () => {
  const w = (wer: string, anfrageId?: string): Wurf => ({ id: `w${wer}`, zeit: 'x', missionId: 'sudeki', wer, name: wer, wuerfel: 'W20', ergebnis: 10, anfrageId });
  let s = neuerSpielstand(SUDEKI, 'g1', id, T(0));
  s = probeAnfordern(s, { stat: 'wahrnehmung', schwierigkeit: 12, anlass: 'Spuren', an: [] }, 'g1', 'alle', T(1));
  s = probeAnfordern(s, { stat: 'staerke', schwierigkeit: 16, anlass: 'Tür', an: ['c2'] }, 'g1', 'nurc2', T(2));
  it('offen, bis die Figur gewürfelt hat', () => {
    expect(offeneAnfragen(s, 'c1', []).map((a) => a.id)).toEqual(['alle']);
    expect(offeneAnfragen(s, 'c2', []).map((a) => a.id)).toEqual(['alle', 'nurc2']);
    expect(offeneAnfragen(s, 'c1', [w('c1', 'alle')])).toEqual([]);
  });
  it('Ergebnisse je Anfrage, Schließen', () => {
    expect(anfrageErgebnisse(s.anfragen[0], [w('c1', 'alle'), w('c2')]).map((x) => x.wer)).toEqual(['c1']);
    expect(offeneAnfragen(anfrageSchliessen(s, 'alle', 'g1'), 'c1', [])).toEqual([]);
  });
});

describe('Aktionswünsche', () => {
  const basis = { missionId: 'sudeki', wer: 'c1', name: 'Lyra', geraet: 'g2', art: 'untersuchen' as const };
  const w1 = wunschErstellen({ ...basis, text: 'Ich schaue unter die Plane.' }, 'w1', T(1));
  const w2 = wunschErstellen({ ...basis, wer: 'c2', name: 'Grok', text: 'Ich rede mit dem Kapitän.' }, 'w2', T(2));
  it('leerer Wunsch wird abgelehnt', () => {
    expect(() => wunschErstellen({ ...basis, text: ' ' }, 'x')).toThrow();
  });
  it('Antwort erledigt den Wunsch und erscheint beim Spieler', () => {
    let s = neuerSpielstand(SUDEKI, 'g1', id, T(0));
    expect(offeneWuensche([w2, w1], s).map((w) => w.id)).toEqual(['w1', 'w2']);
    s = erzaehlen(s, 'Darunter liegt ein Armbrustbolzen.', ['c1'], 'g1', 'a1', T(3), 'antwort', 'w1');
    expect(offeneWuensche([w1, w2], s).map((w) => w.id)).toEqual(['w2']);
    expect(eigeneWuensche([w1, w2], s, 'c1')[0]).toMatchObject({ erledigt: true, antwort: { text: 'Darunter liegt ein Armbrustbolzen.' } });
    s = wunschErledigen(s, 'w2', 'g1');
    expect(offeneWuensche([w1, w2], s)).toEqual([]);
  });
  it('Vereinigung ohne Doppelte', () => {
    expect(wuenscheZusammenfuehren([w1], [w1, w2]).map((w) => w.id)).toEqual(['w1', 'w2']);
  });
});

describe('Spielstand zusammenführen', () => {
  it('Erzählung beider Fassungen bleibt erhalten', () => {
    const basis = neuerSpielstand(SUDEKI, 'g1', id, T(0));
    const a = erzaehlen(basis, 'A', [], 'g1', 'ta', T(1));
    const b = szeneFreigeben(erzaehlen(basis, 'B', [], 'g1', 'tb', T(2)), SUDEKI, 'ankunft', 'g1', 'sz', T(3));
    const m = spielstandZusammenfuehren(a, b)!;
    expect(m.szeneId).toBe('ankunft');
    expect(m.erzaehlung.map((e) => e.text).slice(1)).toEqual(['A', 'B', expect.stringContaining('Hafen')]);
  });
});
