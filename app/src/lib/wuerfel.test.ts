import { describe, expect, it } from 'vitest';
import { augen, neueFremdeWuerfe, probeAuswerten, sichtbareWuerfe, WUERFEL, wuerfeln, wurfText, wurfUrteil, type WurfEingabe } from './wuerfel';

const JETZT = new Date('2026-12-16T18:00:00Z');
const basis: WurfEingabe = { wuerfel: 'W20', missionId: 'sudeki', wer: 'c1', name: 'Lyra', geraet: 'g1' };
/** feste Zufallsfolge */
function folge(...werte: number[]) {
  let i = 0;
  return () => werte[i++ % werte.length];
}

describe('Würfel', () => {
  it('jeder Würfel bleibt in seinem Bereich und trifft alle Seiten', () => {
    for (const { art, seiten } of WUERFEL) {
      const gesehen = new Set<number>();
      for (let i = 0; i < seiten * 60; i++) {
        const a = augen(art);
        expect(a).toBeGreaterThanOrEqual(1);
        expect(a).toBeLessThanOrEqual(seiten);
        gesehen.add(a);
      }
      expect(gesehen.size).toBe(seiten);
    }
  });
  it('Grenzen der Zufallszahl', () => {
    expect(augen('W20', () => 0)).toBe(1);
    expect(augen('W20', () => 0.99999)).toBe(20);
  });
});

describe('Probe: W20 + Stat/2 ≥ Schwierigkeit', () => {
  it('Erfolg und Misserfolg', () => {
    expect(probeAuswerten(9, { stat: 'geschick', statWert: 7, schwierigkeit: 12 })).toEqual({ gesamt: 12, erfolg: true, kritisch: false, patzer: false });
    expect(probeAuswerten(8, { stat: 'geschick', statWert: 7, schwierigkeit: 12 }).erfolg).toBe(false);
  });
  it('20 gelingt immer, 1 misslingt immer', () => {
    expect(probeAuswerten(20, { stat: 'staerke', statWert: 1, schwierigkeit: 30 })).toMatchObject({ erfolg: true, kritisch: true });
    expect(probeAuswerten(1, { stat: 'staerke', statWert: 30, schwierigkeit: 8 })).toMatchObject({ erfolg: false, patzer: true });
  });
});

describe('wuerfeln', () => {
  it('einfacher Wurf', () => {
    const w = wuerfeln(basis, 'w1', JETZT, () => 0.5);
    expect(w).toEqual({ id: 'w1', zeit: JETZT.toISOString(), missionId: 'sudeki', wer: 'c1', name: 'Lyra', geraet: 'g1', wuerfel: 'W20', ergebnis: 11 });
  });
  it('Vorteil nimmt den höheren, Nachteil den niedrigeren Wurf', () => {
    expect(wuerfeln({ ...basis, modus: 'vorteil' }, 'w', JETZT, folge(0.1, 0.8))).toMatchObject({ ergebnis: 17, augen: [3, 17], modus: 'vorteil' });
    expect(wuerfeln({ ...basis, anfrageId: 'a1' }, 'w', JETZT, () => 0.5).anfrageId).toBe('a1');
    expect(wuerfeln({ ...basis, modus: 'nachteil' }, 'w', JETZT, folge(0.1, 0.8))).toMatchObject({ ergebnis: 3, augen: [3, 17] });
  });
  it('mit Probe wird ausgewertet', () => {
    const w = wuerfeln({ ...basis, probe: { stat: 'intelligenz', statWert: 6, schwierigkeit: 16 }, anlass: ' Frostdolch ' }, 'w', JETZT, () => 0.65);
    expect(w).toMatchObject({ ergebnis: 14, gesamt: 17, erfolg: true, anlass: 'Frostdolch' });
    expect(wurfText(w)).toBe('W20: 14 + 3 (Intelligenz) = 17 gegen 16');
    expect(wurfUrteil(w)).toEqual({ text: 'Erfolg', art: 'erfolg' });
  });
  it('Probe nur mit W20', () => {
    expect(wuerfeln({ ...basis, wuerfel: 'W6', probe: { stat: 'staerke', statWert: 4, schwierigkeit: 8 } }, 'w', JETZT, () => 0.5).probe).toBeUndefined();
  });
  it('Testmodus: Ergebnis festlegen, gekennzeichnet', () => {
    const w = wuerfeln({ ...basis, festgelegt: 1, istTest: true, gesteuertVon: 'spielleitung', modus: 'vorteil' }, 'w', JETZT);
    expect(w).toMatchObject({ ergebnis: 1, festgelegt: true, istTest: true, gesteuertVon: 'spielleitung' });
    expect(w.modus).toBeUndefined();
    expect(wuerfeln({ ...basis, wuerfel: 'W6', festgelegt: 99 }, 'w', JETZT).ergebnis).toBe(6);
    expect(wurfUrteil(w)?.art).toBe('patzer');
  });
});

describe('Log', () => {
  const w = (id: string, teil: Partial<ReturnType<typeof wuerfeln>> = {}) => ({ ...wuerfeln(basis, id, new Date(`2026-12-16T18:00:0${id}Z`), () => 0.5), ...teil });
  const log = [w('1'), w('2', { geraet: 'g2' }), w('3', { geraet: 'g2', verdeckt: true }), w('4', { geraet: 'g2', istTest: true })];
  it('neue fremde Würfe: nicht eigene, nicht verdeckte, nicht schon gesehene', () => {
    expect(neueFremdeWuerfe(log, new Set(), 'g1').map((x) => x.id)).toEqual(['2', '4']);
    expect(neueFremdeWuerfe(log, new Set(['2']), 'g1').map((x) => x.id)).toEqual(['4']);
  });
  it('Spieler sehen keine verdeckten Würfe, Testwürfe schon; neueste zuerst', () => {
    expect(sichtbareWuerfe(log, { istSpielleitung: false }).map((x) => x.id)).toEqual(['4', '2', '1']);
    expect(sichtbareWuerfe(log, { istSpielleitung: true }).map((x) => x.id)).toEqual(['4', '3', '2', '1']);
    expect(sichtbareWuerfe(log, { istSpielleitung: false, anzahl: 1 })).toHaveLength(1);
  });
});
