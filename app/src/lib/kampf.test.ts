import { describe, expect, it } from 'vitest';
import {
  bodenRaten,
  feldVariante,
  abstand,
  angriffAuswerten,
  aufstellen,
  erreichbar,
  feld,
  gegnerTeilnehmer,
  heilMenge,
  kampfAuswerten,
  kampfLage,
  karteErzeugen,
  lebenNachKampf,
  reihenfolgeBestimmen,
  siegEp,
  spielerTeilnehmer,
  trefferChance,
  zugFelder,
  type KampfEreignis,
  type Karte,
} from './kampf';
import type { Charakter } from './typen';
import { gesamtWerte } from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Gröndal', istTest: false, level: 1, ep: 0, missionen: [], volk: 'zwerg', geschlecht: 'm', klasse: 'krieger', ...teil };
}

const leer: Karte = { breite: 5, hoehe: 5, felder: '.'.repeat(25) };
let n = 0;
function ev(e: Record<string, unknown>): KampfEreignis {
  n++;
  return { id: `e${String(n).padStart(3, '0')}`, zeit: `2026-12-16T10:00:${String(n).padStart(2, '0')}.000Z`, kampfId: 'k1', von: 'g', ...e } as KampfEreignis;
}

function startEreignis(karte = leer) {
  const s = spielerTeilnehmer(held(), { x: 2, y: 4 });
  const g = gegnerTeilnehmer('raeuber_nahkampf', 1, { x: 2, y: 0 });
  return { s, g, e: ev({ art: 'start', titel: 'Test', karte, teilnehmer: [s, g], reihenfolge: [s.id, g.id], initiative: {} }) };
}

describe('Karte', () => {
  it('erzeugt reproduzierbar dieselbe Karte mit freiem Weg', () => {
    const a = karteErzeugen(42, 'schnee');
    expect(karteErzeugen(42, 'schnee')).toEqual(a);
    expect(a.felder).toHaveLength(80);
    expect(erreichbar(a, { x: 0, y: 9 }, 999, []).has('7,0')).toBe(true);
    for (let x = 0; x < 8; x++) expect(feld(a, x, 0)).toBe('.');
  });
  it('Bewegung: 8 Richtungen, Schnee kostet 2, Hindernisse und Figuren blockieren', () => {
    const k: Karte = { breite: 3, hoehe: 3, felder: '.,.' + '.#.' + '...' };
    const r = erreichbar(k, { x: 0, y: 2 }, 2, [{ x: 1, y: 2 }]);
    expect(r.get('0,1')).toBe(1);
    expect(r.get('1,0')).toBeUndefined(); // über Schnee wäre es 3
    expect(r.has('1,1')).toBe(false);
    expect(r.has('1,2')).toBe(false);
    expect(abstand({ x: 0, y: 0 }, { x: 2, y: 1 })).toBe(2);
  });
});

describe('Teilnehmer und Reihenfolge', () => {
  it('Spielerwerte aus dem Charakter', () => {
    const c = held();
    const t = spielerTeilnehmer(c, { x: 0, y: 0 });
    const w = gesamtWerte(c);
    expect(t.angriff.bonus).toBe(Math.floor(w.staerke / 2));
    expect(t.verteidigung).toBe(8 + Math.floor(w.geschick / 2));
    expect(t.leben).toBe(t.lebenMax);
  });
  it('Initiative: W6 + Wert, höchster zuerst', () => {
    const a = gegnerTeilnehmer('yeti', 1, { x: 0, y: 0 }); // Initiative 1
    const b = gegnerTeilnehmer('schwertrobbe', 1, { x: 1, y: 0 }); // Initiative 4
    const r = reihenfolgeBestimmen([a, b], () => 3);
    expect(r.reihenfolge).toEqual([b.id, a.id]);
    expect(r.wuerfe[a.id]).toBe(4);
  });
  it('Aufstellung: Spieler unten, Gegner oben, alle auf freien Feldern', () => {
    const k = karteErzeugen(7);
    const t = aufstellen(k, [held(), held({ id: 'c2', name: 'B' })], [{ gegner: 'raeuber_nahkampf', anzahl: 3 }]);
    expect(t.filter((x) => x.art === 'gegner')).toHaveLength(3);
    expect(t.filter((x) => x.art === 'spieler').every((x) => x.y >= 8)).toBe(true);
    expect(new Set(t.map((x) => `${x.x},${x.y}`)).size).toBe(5);
  });
});

describe('Angriff', () => {
  const a = spielerTeilnehmer(held(), { x: 0, y: 0 });
  const z = gegnerTeilnehmer('schwertrobbe', 1, { x: 1, y: 0 }); // Verteidigung 10, Rüstung 1
  it('Treffer, Schaden mit Rüstung, mindestens 1, kritisch doppelt', () => {
    expect(angriffAuswerten(a, z, 1, 6).treffer).toBe(false);
    const t = angriffAuswerten(a, z, 10, 4);
    expect(t.treffer).toBe(10 + a.angriff.bonus >= 10);
    expect(t.schaden).toBe(4 + a.angriff.schadenBonus - 1);
    expect(angriffAuswerten(a, z, 20, 1).schaden).toBe(2 * Math.max(1, 1 + a.angriff.schadenBonus - 1));
    expect(trefferChance(a, z)).toBeGreaterThan(50);
  });
});

describe('Kampfverlauf aus dem Log', () => {
  it('Zug, Bewegung, Angriff, Zugende; ungültige Ereignisse werden übergangen', () => {
    const { s, g, e } = startEreignis();
    const log: KampfEreignis[] = [
      e,
      ev({ art: 'bewegen', wer: g.id, x: 2, y: 1 }), // nicht am Zug
      ev({ art: 'bewegen', wer: s.id, x: 2, y: 2 }),
      ev({ art: 'bewegen', wer: s.id, x: 2, y: 1 }),
      ev({ art: 'angriff', wer: s.id, ziel: g.id, wurf: 15, gesamt: 18, treffer: true, kritisch: false, schadenWurf: 5, schaden: 5 }),
      ev({ art: 'angriff', wer: s.id, ziel: g.id, wurf: 15, gesamt: 18, treffer: true, kritisch: false, schadenWurf: 5, schaden: 5 }), // nur eine Aktion
      ev({ art: 'zugEnde', wer: s.id }),
    ];
    const k = kampfAuswerten(log)!;
    const sp = k.teilnehmer.find((x) => x.id === s.id)!;
    const ge = k.teilnehmer.find((x) => x.id === g.id)!;
    expect([sp.x, sp.y]).toEqual([2, 1]);
    expect(ge.leben).toBe(12 - 5);
    expect(k.reihenfolge[k.zug]).toBe(g.id);
    expect(zugFelder(k, sp).size).toBe(0);
    expect(zugFelder(k, ge).size).toBeGreaterThan(0);
  });
  it('zu weite Bewegung zählt nicht', () => {
    const { s, e } = startEreignis();
    const k = kampfAuswerten([e, ev({ art: 'bewegen', wer: s.id, x: 2, y: 0 })])!;
    // Feld besetzt vom Gegner
    expect(k.teilnehmer[0].y).toBe(4);
  });
  it('Am Boden: wird übersprungen; Sieg-EP; Leben nach dem Kampf mindestens 1', () => {
    const { s, g, e } = startEreignis();
    const log = [
      e,
      ev({ art: 'zugEnde', wer: s.id }),
      ev({ art: 'bewegen', wer: g.id, x: 2, y: 3 }),
      ev({ art: 'angriff', wer: g.id, ziel: s.id, wurf: 20, gesamt: 23, treffer: true, kritisch: true, schadenWurf: 6, schaden: 99 }),
      ev({ art: 'zugEnde', wer: g.id }),
    ];
    let k = kampfAuswerten(log)!;
    expect(k.teilnehmer[0].leben).toBe(0);
    expect(kampfLage(k)).toBe('niederlage');
    expect(lebenNachKampf(k, s.id)).toBe(1);
    // Spielleitung heilt, Gegner besiegt
    k = kampfAuswerten([...log, ev({ art: 'leben', wer: s.id, delta: 5 }), ev({ art: 'leben', wer: g.id, delta: -50 })])!;
    expect(kampfLage(k)).toBe('sieg');
    expect(siegEp(k)).toBe(15);
    k = kampfAuswerten([...log, ev({ art: 'ende', ergebnis: 'sieg', ep: 15 }), ev({ art: 'leben', wer: s.id, delta: 5 })])!;
    expect(k.ende?.ergebnis).toBe('sieg');
    expect(k.teilnehmer[0].leben).toBe(0); // nach dem Ende zählt nichts mehr
  });
  it('Heilen: Heiler auf Nachbarfeld, stellt am Boden Liegende wieder auf', () => {
    const h = spielerTeilnehmer(held({ id: 'h', klasse: 'heiler', name: 'Hilde' }), { x: 1, y: 4 });
    const s = { ...spielerTeilnehmer(held(), { x: 2, y: 4 }), leben: 0 };
    const k = kampfAuswerten([ev({ art: 'start', titel: 'T', karte: leer, teilnehmer: [h, s], reihenfolge: [h.id, s.id], initiative: {} }), ev({ art: 'heilen', wer: h.id, ziel: s.id, wurf: 4, menge: heilMenge(h, 4) })])!;
    expect(k.teilnehmer[1].leben).toBe(heilMenge(h, 4));
  });
  it('neuer Kampf ersetzt den alten', () => {
    const { e } = startEreignis();
    const zweiter = { ...startEreignis().e, kampfId: 'k2', titel: 'Zwei' } as KampfEreignis;
    expect(kampfAuswerten([e, zweiter])?.titel).toBe('Zwei');
    expect(kampfAuswerten([])).toBeNull();
  });
});

describe('Gelände-Kacheln', () => {
  it('rät den Boden aus dem Szenentext', () => {
    expect(bodenRaten('Kampf im Laderaum')).toBe('planken');
    expect(bodenRaten('Im Eislabyrinth')).toBe('schnee');
    expect(bodenRaten('Eine dunkle Höhle')).toBe('stein');
    expect(bodenRaten('Am Strand')).toBe('sand');
    expect(bodenRaten('Lichtung im Wald')).toBe('gras');
    expect(bodenRaten('Irgendwo')).toBe('erde');
  });
  it('legt den Boden in die Karte und variiert Felder fest', () => {
    expect(karteErzeugen(5, 'normal', 8, 10, 'planken').boden).toBe('planken');
    expect(karteErzeugen(5).boden).toBeUndefined();
    const v = new Set(Array.from({ length: 40 }, (_, i) => feldVariante(i % 8, Math.floor(i / 8))));
    expect(v.size).toBeGreaterThan(2);
    expect(feldVariante(3, 4)).toBe(feldVariante(3, 4));
  });
});
