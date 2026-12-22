import { describe, expect, it } from 'vitest';
import { folgenIdeen, MINISPIEL_FOLGEN } from '../data/folgen';
import { STATS } from '../data/balance';
import { SUDEKI } from '../data/missionen/sudeki';
import { folgeErledigen, folgeWirkung, offeneFolgen, rueckstandLoeschen, rueckstandMerken } from './folgen';
import { neuerSpielstand, probeAnfordern, spielstandZusammenfuehren, szeneFreigeben } from './spielstand';
import type { Folge, Wurf } from './typen';
import { verlaufMischen } from './verlauf';

const sogProbe = SUDEKI.szenen.find((s) => s.id === 'sog')!.proben![0];
const wurf = (wer: string, anfrageId: string, erfolg: boolean): Wurf => ({ id: `w-${wer}-${anfrageId}`, zeit: '2026-12-22T10:00:00.000Z', missionId: 'sudeki', wer, name: wer, wuerfel: 'W20', ergebnis: 5, erfolg, anfrageId });
let n = 0;
const basis = () => neuerSpielstand(SUDEKI, 'sl', () => `i${++n}`);

describe('Konsequenzen', () => {
  it('Sog-Probe: angekündigte Folge ist −5 Leben und 10 Punkte Rückstand', () => {
    expect(sogProbe.folgen).toHaveLength(1);
    expect(folgeWirkung(sogProbe.folgen![0])).toBe('−5 Leben · 10 Punkte Rückstand im nächsten Rennen');
  });
  it('jeder Misserfolg-Text mit Lebensverlust hat eine passende Folge', () => {
    for (const s of SUDEKI.szenen)
      for (const p of s.proben ?? []) {
        const m = p.misserfolg.match(/−(\d+) Leben/);
        if (m) expect(p.folgen?.[0].leben, `${s.id}: ${p.wofuer}`).toBe(Number(m[1]));
      }
  });
  it('nur Misserfolge, auch nach dem Szenenwechsel, bis entschieden ist', () => {
    let s = probeAnfordern(basis(), { stat: 'ausdauer', schwierigkeit: 16, anlass: 'Sog', an: [], folgen: sogProbe.folgen }, 'sl', 'a1');
    s = probeAnfordern(s, { stat: 'geschick', schwierigkeit: 8, anlass: 'frei', an: [] }, 'sl', 'a2');
    const log = [wurf('c1', 'a1', false), wurf('c2', 'a1', true), wurf('c1', 'a2', false)];
    expect(offeneFolgen(s, log).map((f) => f.schluessel)).toEqual(['a1:c1', 'a2:c1']);
    const danach = szeneFreigeben(s, SUDEKI, 'schwimmrennen', 'sl', 'x');
    expect(offeneFolgen(danach, log).map((f) => f.schluessel)).toEqual(['a1:c1']);
    const fertig = folgeErledigen(danach, 'a1:c1', 'sl');
    expect(offeneFolgen(fertig, log)).toEqual([]);
    expect(spielstandZusammenfuehren(fertig, danach)!.folgenErledigt).toEqual(['a1:c1']);
  });
  it('Rückstand sammelt sich und ist nach dem Rennen weg', () => {
    const s = rueckstandMerken(rueckstandMerken(basis(), ['c1', 'c2'], 10, 'sl'), ['c1'], 5, 'sl');
    expect(s.rueckstand).toEqual({ c1: 15, c2: 10 });
    expect(rueckstandLoeschen(s, 'sl').rueckstand).toEqual({});
  });
  it('Ideen: für jeden Wert und jedes Minispiel, Texte eindeutig', () => {
    const pruefe = (l: Folge[]) => {
      expect(l.length).toBeGreaterThanOrEqual(4);
      expect(new Set(l.map((f) => f.text)).size).toBe(l.length);
      for (const f of l) expect(!!f.stat).toBe(!!f.wert);
    };
    for (const s of STATS) pruefe(folgenIdeen(s.id));
    for (const l of Object.values(MINISPIEL_FOLGEN)) pruefe(l);
  });
});

describe('Gemeinsamer Verlauf', () => {
  it('mischt Erzählung und Würfe nach Zeit, neueste zuerst', () => {
    const e = (id: string, zeit: string) => ({ id, zeit, art: 'text' as const, text: id });
    const w = (id: string, zeit: string) => ({ ...wurf('c1', 'a', true), id, zeit });
    const r = verlaufMischen([e('e1', '2026-12-22T10:00'), e('e2', '2026-12-22T10:04')], [w('w1', '2026-12-22T10:02'), w('w2', '2026-12-22T10:05')]);
    expect(r.map((x) => x.id)).toEqual(['w2', 'e2', 'w1', 'e1']);
  });
});
