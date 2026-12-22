import { describe, expect, it } from 'vitest';
import { angelegt, anlegen, inventarEintraege, passendFuer, ruestungsWert, skillsOffen } from './ausruestung';
import { angriffAuswerten, kampfAuswerten, schadenBerechnen, schadenRechnung, skillAngriff, skillMoeglich, spielerTeilnehmer, gegnerTeilnehmer, type KampfEreignis } from './kampf';
import { skillNachId } from '../data/skills';
import type { Charakter } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Gröndal', istTest: false, level: 1, ep: 0, missionen: [], volk: 'mensch', geschlecht: 'm', klasse: 'krieger', ...teil };
}

describe('Inventar und Ausrüstung', () => {
  it('Grundausstattung ist immer da und angelegt', () => {
    const c = held();
    expect(inventarEintraege(c).map((e) => e.schluessel)).toEqual(['schwert', 'holzschild', 'lederwams']);
    const a = angelegt(c);
    expect(a.waffe?.id).toBe('schwert');
    expect(a.schild?.id).toBe('holzschild');
    expect(ruestungsWert(c)).toBe(2);
    expect(ruestungsWert({ ...c, volk: 'zwerg' })).toBe(3);
  });
  it('Belohnungen per Name landen im Inventar, nur Erlaubtes ist anlegbar', () => {
    const c = held({ belohnungen: [{ id: 'b', zeit: 'z', art: 'gegenstand', gegenstand: 'Kriegshammer' }, { id: 'b2', zeit: 'z', art: 'gegenstand', gegenstand: 'Bogen' }, { id: 'b3', zeit: 'z', art: 'gegenstand', gegenstand: 'Goldener Kelch' }] });
    expect(inventarEintraege(c).at(-1)).toMatchObject({ text: 'Goldener Kelch', item: undefined });
    expect(passendFuer(c, 'waffe').map((i) => i.id)).toEqual(['schwert', 'kriegshammer']);
    const z = anlegen(c, 'waffe', 'kriegshammer');
    expect(angelegt(z).waffe?.id).toBe('kriegshammer');
    expect(angelegt(z).schild).toBeUndefined(); // Zweihand
    expect(angelegt(anlegen(c, 'waffe', 'bogen')).waffe?.id).toBe('schwert'); // Krieger darf keinen Bogen → Grundausstattung
  });
  it('Schwere Rüstung kostet Bewegung, Magier darf sie nicht tragen', () => {
    const k = held({ inventar: ['plattenruestung'] });
    const vorher = abgeleitet(held(), gesamtWerte(held())).bewegung;
    expect(abgeleitet(anlegen(k, 'brust', 'plattenruestung'), gesamtWerte(k)).bewegung).toBe(vorher - 1);
    expect(passendFuer(held({ klasse: 'magier', inventar: ['plattenruestung'] }), 'brust').map((i) => i.id)).toEqual(['robe']);
  });
  it('ein Skill pro Levelaufstieg', () => {
    expect(skillsOffen({ klasse: 'magier', skills: [] }, 1)).toBe(0);
    expect(skillsOffen({ klasse: 'magier', skills: [] }, 3)).toBe(2);
    expect(skillsOffen({ klasse: 'magier', skills: ['feuerball', 'wuchtschlag'] }, 3)).toBe(1); // fremder Skill zählt nicht
  });
  it('passive Skills wirken auf Werte, Leben und Rüstung', () => {
    const c = held({ skills: ['standhaft', 'kampfgeist'] });
    expect(gesamtWerte(c).staerke).toBe(gesamtWerte(held()).staerke + 1);
    expect(abgeleitet(c, gesamtWerte(c)).leben).toBe(abgeleitet(held(), gesamtWerte(held())).leben + 5 + 3);
    expect(ruestungsWert(c)).toBe(3);
  });
});

describe('Schaden mit Arten und Elementen', () => {
  const ziel = { ruestung: 2, resistenzen: [], schwaechen: [] };
  it('Schlag ignoriert Rüstung, Schnitt doppelt gegen Rüstung 0', () => {
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'stich' }, ziel, 4)).toBe(2);
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'schlag' }, ziel, 4)).toBe(4);
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'schnitt' }, { ...ziel, ruestung: 0 }, 4)).toBe(8);
  });
  it('Schwäche doppelt, Resistenz halb, kritisch doppelt', () => {
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'magie', element: 'feuer' }, { ruestung: 0, schwaechen: ['feuer'] }, 5)).toBe(10);
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'stich', element: 'wasser' }, { ruestung: 0, resistenzen: ['wasser'] }, 5)).toBe(2);
    expect(schadenBerechnen({ schadenBonus: 0, schadensart: 'stich' }, { ruestung: 0 }, 3, true)).toBe(6);
  });
});

describe('Skills und Nachladen im Kampf', () => {
  const karte = { breite: 5, hoehe: 5, felder: '.'.repeat(25) };
  let n = 0;
  const ev = (e: Record<string, unknown>) => ({ id: `e${String(++n).padStart(3, '0')}`, zeit: `2026-12-16T10:00:${String(n).padStart(2, '0')}.000Z`, kampfId: 'k', von: 'g', ...e }) as KampfEreignis;

  it('Mana-Skill: Reichweite des Skills, Mana wird verbraucht', () => {
    const m = spielerTeilnehmer(held({ id: 'm', klasse: 'magier', skills: ['feuerball'] }), { x: 2, y: 4 });
    const g = gegnerTeilnehmer('yeti', 1, { x: 2, y: 0 });
    expect(m.skills).toEqual(['funkenschlag', 'feuerball']);
    const fb = skillNachId('feuerball')!;
    expect(skillAngriff(m, fb)?.element).toBe('feuer');
    const k = kampfAuswerten([
      ev({ art: 'start', titel: 'T', karte, teilnehmer: [m, g], reihenfolge: [m.id, g.id], initiative: {} }),
      ev({ art: 'angriff', wer: m.id, ziel: g.id, wurf: 15, gesamt: 18, treffer: true, kritisch: false, schadenWurf: 5, schaden: 20, skill: 'feuerball' }),
    ])!;
    expect(k.teilnehmer[1].leben).toBe(20);
    expect(k.teilnehmer[0].mana).toBe(m.mana! - 7);
    expect(k.verlauf.at(-1)).toContain('Feuerball');
  });
  it('Skill ohne Mana nur einmal pro Kampf; Armbrust muss nachladen', () => {
    const s = spielerTeilnehmer(held({ id: 's', klasse: 'schurke', skills: ['wurfmesser'], inventar: ['armbrust'], ausruestung: { waffe: 'armbrust' } }), { x: 2, y: 4 });
    const g = gegnerTeilnehmer('yeti', 1, { x: 2, y: 2 });
    expect(s.angriff.nachladen).toBe(true);
    const basis = [ev({ art: 'start', titel: 'T', karte, teilnehmer: [s, g], reihenfolge: [s.id, g.id], initiative: {} })];
    const schuss = (extra = {}) => ev({ art: 'angriff', wer: s.id, ziel: g.id, wurf: 15, gesamt: 18, treffer: true, kritisch: false, schadenWurf: 1, schaden: 1, ...extra });
    const runde = () => [ev({ art: 'zugEnde', wer: s.id }), ev({ art: 'zugEnde', wer: g.id })];
    const k = kampfAuswerten([...basis, schuss(), ...runde(), schuss(), ...runde(), schuss()])!;
    expect(k.teilnehmer[1].leben).toBe(40 - 2); // Runde 2 nachladen
    const k2 = kampfAuswerten([...basis, schuss({ skill: 'wurfmesser' }), ...runde(), schuss({ skill: 'wurfmesser' })])!;
    expect(k2.teilnehmer[1].leben).toBe(39);
    expect(skillMoeglich(k2, k2.teilnehmer[0], skillNachId('wurfmesser')!)).toBe(false);
  });
});

describe('Zwei Würfe pro Angriff', () => {
  it('Schaden kommt vom Waffenwürfel, nicht vom W20, und der Rechenweg steht dabei', () => {
    const a = spielerTeilnehmer(held({ id: 's', klasse: 'schurke' }), { x: 0, y: 0 });
    const g = gegnerTeilnehmer('yeti', 1, { x: 1, y: 0 });
    expect(a.angriff.wuerfel).toBe('W4');
    const kleiner = angriffAuswerten(a, g, 15, 3);
    expect(angriffAuswerten(a, g, 19, 3).schaden).toBe(kleiner.schaden);
    expect(kleiner.schaden).toBe(3 + a.angriff.schadenBonus - g.ruestung);
    expect(kleiner.rechnung).toContain('W4: 3');
    expect(angriffAuswerten(a, g, 1, 3)).toMatchObject({ treffer: false, schaden: 0, rechnung: '' });
    expect(schadenRechnung({ wuerfel: 'W6', schadenBonus: 2, schadensart: 'schnitt' }, { ruestung: 0 }, 4, true)).toEqual({ schaden: 24, text: 'W6: 4 +2 Bonus ×2 Schnitt ohne Rüstung ×2 kritisch' });
  });
});
