import { describe, expect, it } from 'vitest';
import { kampfAuswerten, type KampfEreignis } from './kampf';
import {
  ausgaenge,
  labyrinthErzeugen,
  labyrinthSichtbar,
  raetselTeile,
  rennPunkte,
  spezialAufbauen,
  spezialAuswerten,
  spezialSchaden,
  type SpezialAufbau,
} from './spezial';
import type { Charakter } from './typen';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Lyra', istTest: false, level: 1, ep: 0, missionen: [], volk: 'elf', geschlecht: 'w', klasse: 'bogenschuetze', ...teil };
}

let n = 0;
function ev(e: Record<string, unknown>, kampfId = 's1'): KampfEreignis {
  n++;
  return { id: `e${String(n).padStart(3, '0')}`, zeit: `2026-12-16T11:00:${String(n).padStart(2, '0')}.000Z`, kampfId, von: 'g', ...e } as KampfEreignis;
}
const fest = (...werte: number[]) => {
  let i = 0;
  return () => werte[i++ % werte.length];
};

describe('Rennen', () => {
  const a = spezialAufbauen({ typ: 'rennen', ziel: 30, verfolger: { name: 'Schwertrobben', ab: 2, bonus: 4 } }, [held(), held({ id: 'c2', name: 'Grok', klasse: 'krieger', volk: 'zwerg' })], fest(0.5));
  it('schreibt die Werte der Figuren beim Start fest', () => {
    if (a.typ !== 'rennen') throw new Error();
    expect(a.figuren).toHaveLength(2);
    expect(a.figuren[0].statWert).toBeGreaterThan(0);
    expect(rennPunkte(a.figuren[0], 10)).toBe(10 + Math.floor(a.figuren[0].statWert / 2));
    expect(rennPunkte(a.figuren[0], 10, 3)).toBe(10 + Math.floor(a.figuren[0].statWert / 2) + 3 + a.figuren[0].boostWert);
  });
  it('zählt Punkte, erlaubt einen Wurf pro Runde und Boost nur einmal, Verfolger holen ein', () => {
    const liste = [
      ev({ art: 'spStart', titel: 'Schwimmen', aufbau: a }),
      ev({ art: 'spRennen', wer: 'c1', wurf: 20, boost: 6 }),
      ev({ art: 'spRennen', wer: 'c1', wurf: 20 }), // zweiter Wurf in Runde 1: ignoriert
      ev({ art: 'spRennen', wer: 'c2', wurf: 1 }),
      ev({ art: 'spVerfolger', wurf: 20, schaden: 3 }), // Runde 1: Verfolger noch nicht dabei
      ev({ art: 'spRennen', wer: 'c2', wurf: 2, boost: 1 }),
      ev({ art: 'spVerfolger', wurf: 10, schaden: 4 }), // Runde 2: 14 Punkte
    ];
    const s = spezialAuswerten(liste)!;
    expect(s.rennen!.imZiel).toEqual(['c1']);
    expect(s.rennen!.runde).toBe(3);
    expect(s.rennen!.verfolger).toBe(14);
    expect(s.rennen!.boostGenutzt).toEqual(['c1', 'c2']);
    expect(s.rennen!.punkte.c2).toBeLessThanOrEqual(14);
    expect(spezialSchaden(s, 'c2')).toBe(4);
    expect(spezialSchaden(s, 'c1')).toBe(0);
  });
  it('stört den Kampf nicht und umgekehrt', () => {
    const liste = [ev({ art: 'spStart', titel: 'Schwimmen', aufbau: a })];
    expect(kampfAuswerten(liste)).toBeNull();
    expect(spezialAuswerten([])).toBeNull();
  });
});

describe('Labyrinth', () => {
  const k = labyrinthErzeugen(42, 6, 8);
  it('ist ein perfektes Labyrinth: alle Zellen verbunden, Weg vom Start zum Ziel', () => {
    let kanten = 0;
    for (let y = 0; y < k.hoehe; y++) for (let x = 0; x < k.breite; x++) kanten += ausgaenge(k, { x, y }).length;
    expect(kanten / 2).toBe(k.breite * k.hoehe - 1);
    expect(k.weg[0]).toBe(`${k.start.x},${k.start.y}`);
    expect(k.weg.at(-1)).toBe(`${k.ziel.x},${k.ziel.y}`);
    expect(k.weg.length).toBeGreaterThan(5);
    expect(labyrinthErzeugen(42, 6, 8)).toEqual(k);
  });
  it('bewegt die Gruppe nur durch offene Gänge und erkennt das Ziel', () => {
    const a: SpezialAufbau = { typ: 'labyrinth', seed: 42, breite: 6, hoehe: 8 };
    const schritte = k.weg.slice(1).map((p) => {
      const [x, y] = p.split(',').map(Number);
      return ev({ art: 'spSchritt', x, y }, 'l1');
    });
    const wand = ev({ art: 'spSchritt', x: 0, y: 0 }, 'l1');
    const s = spezialAuswerten([ev({ art: 'spStart', titel: 'Eis', aufbau: a }, 'l1'), wand, ...schritte])!;
    expect(s.geschafft).toBe(true);
    expect(s.labyrinth!.x).toBe(k.ziel.x);
    const anfang = spezialAuswerten([ev({ art: 'spStart', titel: 'Eis', aufbau: a }, 'l2')])!;
    expect(labyrinthSichtbar(anfang.labyrinth!).size).toBe(1 + ausgaenge(k, k.start).length);
  });
});

describe('Rätsel', () => {
  const a = spezialAufbauen({ typ: 'raetsel' }, [held(), held({ id: 'c2', name: 'Grok' })], fest(0, 0.2, 0.4)) as Extract<SpezialAufbau, { typ: 'raetsel' }>;
  it('verteilt die Stellen auf die Figuren', () => {
    expect(a.code).toHaveLength(3);
    expect(raetselTeile(a, 'c1')).toEqual([0, 2]);
    expect(raetselTeile(a, 'c2')).toEqual([1]);
    expect(raetselTeile(a, 'sl')).toEqual([]);
  });
  it('zählt richtige Stellen, löst und scheitert nach den Versuchen', () => {
    const falsch = a.code.map((z, i) => (i === 0 ? z : '❌'));
    const s = spezialAuswerten([ev({ art: 'spStart', titel: 'Tor', aufbau: a }, 'r1'), ev({ art: 'spEingabe', wer: 'c1', code: falsch }, 'r1'), ev({ art: 'spEingabe', wer: 'c2', code: a.code }, 'r1')])!;
    expect(s.raetsel!.versuche[0].richtig).toBe(1);
    expect(s.geschafft).toBe(true);
    const x = spezialAuswerten([ev({ art: 'spStart', titel: 'Tor', aufbau: a }, 'r2'), ...[1, 2, 3].map(() => ev({ art: 'spEingabe', code: falsch }, 'r2'))])!;
    expect(x.gescheitert).toBe(true);
  });
});
