import { describe, expect, it } from 'vitest';
import { EIGENSCHAFTEN, ZEICHEN } from '../data/raetsel';
import { kampfAuswerten, zufallAus, type KampfEreignis } from './kampf';
import {
  ausgaenge,
  labyrinthErzeugen,
  labyrinthGehbar,
  labyrinthRichtung,
  labyrinthSichtbar,
  labyrinthWeg,
  labyrinthZiel,
  luegenZu,
  passendeZeichen,
  raetselSprueche,
  raetselTeile,
  rennPunkte,
  spezialAufbauen,
  spezialAuswerten,
  spezialSchaden,
  spruchPaare,
  waechterNaehe,
  type LabyrinthStand,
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

describe('Labyrinth mit Zugregel (0.12.0)', () => {
  const figuren = [held(), held({ id: 'c2', name: 'Grok' }), held({ id: 'c3', name: 'Mira' })];
  const a = spezialAufbauen({ typ: 'labyrinth' }, figuren, fest(0.37)) as Extract<SpezialAufbau, { typ: 'labyrinth' }>;
  const start = () => ev({ art: 'spStart', titel: 'Eis', aufbau: a }, 'z1');
  const lab = (...e: KampfEreignis[]) => spezialAuswerten([...e])!.labyrinth!;

  it('ist größer, hat Siegel und einen schlafenden Wächter in der Mitte', () => {
    const l = lab(start());
    expect(l.karte.breite * l.karte.hoehe).toBeGreaterThan(90);
    expect(new Set(l.siegel).size).toBe(3);
    expect(l.siegel).not.toContain(`${l.karte.ziel.x},${l.karte.ziel.y}`);
    expect(waechterNaehe(l)).toBe('schlaeft');
    expect(labyrinthRichtung(l)).toMatch(/en$/);
  });
  it('nur wer führt, würfelt und geht; ohne Wurf keine Bewegung', () => {
    const st = start();
    const l0 = lab(st);
    const n = ausgaenge(l0.karte, l0)[0];
    expect(labyrinthGehbar(l0).size).toBe(0);
    expect(lab(st, ev({ art: 'spSchritt', wer: 'c1', ...n }, 'z1')).besucht).toHaveLength(1);
    expect(lab(st, ev({ art: 'spLos', wer: 'c2', wurf: 4 }, 'z1')).zug!.schritte).toBeNull();
    const los = ev({ art: 'spLos', wer: 'c1', wurf: 4 }, 'z1');
    const l1 = lab(st, los);
    expect(l1.zug!.schritte).toBeGreaterThanOrEqual(4);
    expect(labyrinthGehbar(l1).size).toBeGreaterThan(0);
    const weiter = lab(st, los, ev({ art: 'spWeiter', wer: 'c1' }, 'z1'), ev({ art: 'spWeiter', wer: 'c1' }, 'z1'));
    expect(weiter.zug!.dran).toBe(1); // zweites „weiter“ von c1 zählt nicht mehr
  });

  /** Spielt optimal mit Kenntnis der Karte durch; `ziele` = Felder in Reihenfolge. */
  function laufen(ziele: (l: LabyrinthStand) => { x: number; y: number }, maxZuege: number) {
    const e = [start()];
    let s = spezialAuswerten(e)!;
    while (!s.geschafft && s.labyrinth!.zug!.zuege < maxZuege) {
      const l = s.labyrinth!;
      const wer = l.zug!.figuren[l.zug!.dran].id;
      const p = labyrinthWeg(l.karte, l, ziele(l))[0];
      e.push({ ...ev(l.zug!.schritte === null ? { art: 'spLos', wer, wurf: 4 } : p ? { art: 'spSchritt', wer, ...p } : { art: 'spWeiter', wer }, 'z1'), zeit: `2026-12-16T12:${String(e.length).padStart(5, '0')}` });
      s = spezialAuswerten(e)!;
    }
    return s;
  }
  it('die Mitte öffnet sich erst mit allen Siegeln', () => {
    const direkt = laufen((l) => l.karte.ziel, 12);
    expect(direkt.geschafft).toBe(false);
    expect(direkt.verlauf.join()).toContain('verschlossen');
    const s = laufen(labyrinthZiel, 60);
    expect(s.geschafft).toBe(true);
    expect(s.labyrinth!.gefunden).toHaveLength(3);
    // auch auf dem besten Weg mehr als zwei Runden: Einer allein rennt nicht mehr durch
    expect(s.labyrinth!.zug!.zuege).toBeGreaterThan(6);
  });
  it('der Wächter kommt näher und trifft, wer geführt hat; Schaden zählt fürs Leben', () => {
    const e = [start()];
    for (let i = 0; i < 80; i++) e.push({ ...ev({ art: 'spWeiter', wer: figuren[i % 3].id }, 'z1'), zeit: `2026-12-16T12:${String(i).padStart(5, '0')}` });
    const s = spezialAuswerten(e)!;
    const summe = figuren.reduce((n, f) => n + spezialSchaden(s, f.id), 0);
    expect(summe).toBeGreaterThan(0);
    expect(s.verlauf.join()).toContain('erwischt euch');
  });
  it('jedes Labyrinth ist lösbar', () => {
    for (let i = 0; i < 25; i++) {
      const b = spezialAufbauen({ typ: 'labyrinth' }, figuren, fest(i / 25)) as typeof a;
      const l = lab(ev({ art: 'spStart', titel: 'Eis', aufbau: b }, `m${i}`));
      expect(l.siegel).toHaveLength(3);
      for (const x of l.siegel) {
        const [sx, sy] = x.split(',').map(Number);
        expect(labyrinthWeg(l.karte, l.karte.start, { x: sx, y: sy }).length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Rückstand im Rennen', () => {
  it('startet mit weniger Punkten', () => {
    const a = spezialAufbauen({ typ: 'rennen' }, [held(), held({ id: 'c2', name: 'Grok' })], fest(0.5), { c2: 10 });
    const s = spezialAuswerten([ev({ art: 'spStart', titel: 'Schwimmen', aufbau: a }, 'rs')])!;
    expect(s.rennen!.punkte).toEqual({ c1: 0, c2: -10 });
    expect(s.verlauf.join()).toContain('Grok startet mit 10 Punkten Rückstand');
  });
});

describe('Rätsel mit Sprüchen', () => {
  it('jeder Spruch allein ist mehrdeutig, jedes Zeichen hat ein eindeutiges Paar mit möglicher Lüge', () => {
    for (const e of EIGENSCHAFTEN) {
      expect(e.passt.length, e.id).toBeGreaterThan(1);
      for (const z of e.passt) expect(ZEICHEN[z], `${e.id} ${z}`).toBeDefined();
    }
    for (const z of Object.keys(ZEICHEN)) {
      expect(spruchPaare(z).length, z).toBeGreaterThan(0);
      expect(spruchPaare(z).some((p) => luegenZu(p).length > 0), z).toBe(true);
    }
  });
  it('ist immer eindeutig lösbar, verteilt die Sprüche und lügt genau einmal', () => {
    for (const anzahl of [1, 2, 3, 4, 5]) {
      for (let n = 0; n < 60; n++) {
        const z = zufallAus(n * 31 + anzahl);
        const figuren = Array.from({ length: anzahl }, (_, i) => held({ id: `c${i}`, name: `F${i}` }));
        const a = spezialAufbauen({ typ: 'raetsel' }, figuren, z) as Extract<SpezialAufbau, { typ: 'raetsel' }>;
        expect(new Set(a.code).size).toBe(a.code.length);
        expect(a.sprueche!.filter((x) => x.luege)).toHaveLength(anzahl > 1 ? 1 : 0);
        for (const f of figuren) expect(raetselSprueche(a, f.id).length).toBeGreaterThan(0);
        a.code.forEach((zeichen, stelle) => {
          const hier = a.sprueche!.filter((x) => x.stelle === stelle);
          // ohne zu wissen, wer lügt: genau ein Paar von Sprüchen passt zusammen, und zwar auf die Lösung
          const paare = hier.flatMap((x, i) => hier.slice(i + 1).map((y) => passendeZeichen([x.eigenschaft, y.eigenschaft]))).filter((p) => p.length);
          expect(paare).toEqual([[zeichen]]);
          if (anzahl > 1) expect(new Set(hier.map((x) => x.an)).size).toBeGreaterThan(1);
        });
      }
    }
  });
  it('zählt richtige Stellen, scheitert nach den Versuchen, Tipp und Zusatzversuch', () => {
    const a = spezialAufbauen({ typ: 'raetsel' }, [held(), held({ id: 'c2', name: 'Grok' })], fest(0, 0.2, 0.4)) as Extract<SpezialAufbau, { typ: 'raetsel' }>;
    const falsch = a.code.map((z, i) => (i === 0 ? z : '❌'));
    const fehl = () => [1, 2, 3].map(() => ev({ art: 'spEingabe', code: falsch }, 'r2'));
    const beginn = ev({ art: 'spStart', titel: 'Tor', aufbau: a }, 'r2');
    const drei = [beginn, ...fehl()];
    const x = spezialAuswerten(drei)!;
    expect(x.raetsel!.versuche[0].richtig).toBe(1);
    expect(x.gescheitert).toBe(true);
    const y = spezialAuswerten([...drei, ev({ art: 'spTipp' }, 'r2'), ev({ art: 'spVersuch' }, 'r2'), ev({ art: 'spEingabe', wer: 'c2', code: a.code }, 'r2')])!;
    expect(y.raetsel!.tipp).toBe(true);
    expect(y.geschafft).toBe(true);
    expect(y.gescheitert).toBe(false);
  });
  it('alte Rätsel ohne Sprüche zeigen weiter ihre Stelle', () => {
    const alt: Extract<SpezialAufbau, { typ: 'raetsel' }> = { typ: 'raetsel', code: ['🔥', '🌙', '🔥'], zeichen: ['🔥', '🌙'], versuche: 3, figuren: [{ id: 'c1', name: 'A' }, { id: 'c2', name: 'B' }], frage: '' };
    expect(raetselTeile(alt, 'c1')).toEqual([0, 2]);
    expect(raetselTeile(alt, 'c2')).toEqual([1]);
    expect(raetselTeile(alt, 'sl')).toEqual([]);
  });
});
