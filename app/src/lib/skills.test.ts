import { describe, expect, it } from 'vitest';
import { darfTragen, itemBeschreibung, ITEMS } from '../data/items';
import { KLASSEN } from '../data/klassen';
import { klassenSkills, SKILLS, skillNachId, skillWerte, startSkill } from '../data/skills';
import { angelegt, gelernteSkills, passendFuer, skillsOffen } from './ausruestung';
import { angriffAuswerten, flaechenSchaden, gegnerTeilnehmer, kampfAuswerten, skillAngriff, skillMoeglich, spielerTeilnehmer, trefferChance, zugBeginn, zustandGeben, type KampfEreignis, type Teilnehmer } from './kampf';
import type { Charakter } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'a', geaendert: 'x', geaendertVon: 'g', name: 'Ada', istTest: false, level: 1, ep: 0, missionen: [], volk: 'mensch', geschlecht: 'w', klasse: 'krieger', ...teil };
}
const karte = { breite: 8, hoehe: 10, felder: '.'.repeat(80) };
let n = 0;
const ev = (e: Record<string, unknown>) => ({ id: `e${++n}`, zeit: String(n).padStart(6, '0'), kampfId: 'k', von: 'g', ...e }) as KampfEreignis;
const start = (t: Teilnehmer[]) => ev({ art: 'start', titel: 'T', karte, teilnehmer: t, reihenfolge: t.map((x) => x.id), initiative: {} });
const wicht = (nr: number, x: number, y: number) => gegnerTeilnehmer('raeuber_nahkampf', nr, { x, y });
const treffer = (wer: Teilnehmer, ziel: Teilnehmer, skill: string, extra = {}) => ev({ art: 'angriff', wer: wer.id, ziel: ziel.id, wurf: 15, gesamt: 18, treffer: true, kritisch: false, schadenWurf: 3, schaden: 4, skill, ...extra });
const ende = (t: Teilnehmer) => ev({ art: 'zugEnde', wer: t.id });

describe('Skill-Liste', () => {
  it('jede Klasse: ein Start-Skill und acht zur Wahl, ab Level 2 immer genug Auswahl', () => {
    for (const k of KLASSEN) {
      expect(startSkill(k.id)?.abLevel, k.id).toBe(1);
      expect(klassenSkills(k.id)).toHaveLength(8);
      for (let lv = 2; lv <= 8; lv++) expect(klassenSkills(k.id).filter((s) => s.abLevel <= lv).length, `${k.id} ${lv}`).toBeGreaterThanOrEqual(lv - 1);
    }
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length);
    expect(new Set(SKILLS.map((s) => s.name)).size).toBe(SKILLS.length);
  });
  it('Klassen ohne Mana haben Skills ohne Mana, die anderen können ihren teuersten bezahlen', () => {
    for (const k of KLASSEN) {
      const mana = abgeleitet(held({ klasse: k.id }), gesamtWerte(held({ klasse: k.id }))).mana;
      for (const s of SKILLS.filter((x) => x.klasse === k.id)) {
        const kosten = s.wirkung.typ === 'passiv' ? 0 : s.wirkung.mana;
        if (!k.mana) expect(kosten, s.id).toBe(0);
        else expect(kosten, s.id).toBeLessThanOrEqual(mana);
        expect(skillWerte(s).length).toBeGreaterThan(8);
      }
    }
  });
  it('Start-Skill zählt nicht als gewählter Skill', () => {
    const c = held({ skills: ['wuchtschlag'] });
    expect(gelernteSkills(c).map((s) => s.id)).toEqual(['schildstoss', 'wuchtschlag']);
    expect(skillsOffen(c, 3)).toBe(1);
  });
});

describe('Neue Wirkungen im Kampf', () => {
  it('Schildstoß: Gegner setzt einen Zug aus und ist danach kurz immun', () => {
    const a = spielerTeilnehmer(held(), { x: 3, y: 5 });
    const g = wicht(1, 3, 4);
    const k = kampfAuswerten([start([a, g]), treffer(a, g, 'schildstoss'), ende(a)])!;
    expect(k.zug).toBe(0); // gleich wieder Ada
    expect(k.runde).toBe(2);
    expect(k.verlauf.join()).toContain('setzt aus (Betäubt)');
    expect(zustandGeben(k.teilnehmer[1], { name: 'Schläft', runden: 1, aussetzen: true })).toBe(false);
  });
  it('Feuerball trifft Nachbarn mit halbem Schaden, entfernte nicht', () => {
    const a = spielerTeilnehmer(held({ klasse: 'magier', skills: ['feuerball'] }), { x: 3, y: 5 });
    const [g1, g2, g3] = [wicht(1, 3, 2), wicht(2, 4, 2), wicht(3, 7, 2)];
    const sk = skillNachId('feuerball')!;
    const weitere = flaechenSchaden({ teilnehmer: [a, g1, g2, g3] }, a, g1, sk, 6);
    expect(weitere).toEqual([{ ziel: g2.id, schaden: Math.floor(angriffAuswerten(a, g1, 15, 6, skillAngriff(a, sk)).schaden / 2) }]);
    // ein untergeschobenes, zu weit entferntes Ziel zählt nicht
    const k = kampfAuswerten([start([a, g1, g2, g3]), treffer(a, g1, 'feuerball', { weitere: [...weitere, { ziel: g3.id, schaden: 5 }] })])!;
    expect(k.teilnehmer[2].leben).toBe(g2.leben - weitere[0].schaden);
    expect(k.teilnehmer[3].leben).toBe(g3.leben);
  });
  it('Gift wirkt zu Beginn der nächsten drei Züge und kann besiegen', () => {
    const a = spielerTeilnehmer(held({ klasse: 'schurke', skills: ['giftklinge'] }), { x: 3, y: 5 });
    const g = gegnerTeilnehmer('yeti', 1, { x: 3, y: 4 });
    const k = kampfAuswerten([start([a, g]), treffer(a, g, 'giftklinge'), ...[1, 2, 3, 4].flatMap(() => [ende(a), ende(g)])])!;
    expect(k.teilnehmer[1].leben).toBe(g.leben - 4 - 9);
    const schwach = { ...g, leben: 6 };
    const tot = kampfAuswerten([start([a, schwach]), treffer(a, schwach, 'giftklinge'), ende(a)])!;
    expect(tot.teilnehmer[1].leben).toBe(0);
    expect(tot.verlauf.join()).toContain('besiegt');
  });
  it('Stärkung gilt zwei eigene Züge lang, stapelt nicht und verschwindet sauber', () => {
    const a = spielerTeilnehmer(held(), { x: 3, y: 5 });
    const g = wicht(1, 3, 4);
    const w = skillNachId('rauchbombe')!.wirkung;
    if (w.typ !== 'staerken') throw new Error();
    const vorher = a.verteidigung;
    zustandGeben(a, w.zustand);
    zustandGeben(a, w.zustand);
    expect(a.verteidigung).toBe(vorher + 4);
    expect(trefferChance(g, a)).toBeLessThan(trefferChance(g, { ...a, verteidigung: vorher }));
    zugBeginn(a);
    zugBeginn(a);
    expect(a.verteidigung).toBe(vorher + 4);
    zugBeginn(a);
    expect(a.verteidigung).toBe(vorher);
    expect(a.zustaende).toEqual([]);
  });
  it('Mutlied trifft nur Verbündete in Reichweite und verbessert Treffer und Schaden', () => {
    const b = spielerTeilnehmer(held({ klasse: 'barde' }), { x: 3, y: 5 });
    const nah = spielerTeilnehmer(held({ id: 'b' }), { x: 4, y: 5 });
    const fern = spielerTeilnehmer(held({ id: 'c' }), { x: 3, y: 9 });
    const g = wicht(1, 5, 4);
    const k = kampfAuswerten([start([b, nah, fern, g]), ev({ art: 'staerken', wer: b.id, ziel: b.id, skill: 'mutlied' })])!;
    const [, n1, f1, g1] = k.teilnehmer;
    expect(f1.zustaende).toEqual([]);
    expect(angriffAuswerten(n1, g1, 10, 3).gesamt).toBe(angriffAuswerten(nah, g, 10, 3).gesamt + 2);
    expect(k.teilnehmer[0].mana).toBe(b.mana! - 4);
    expect(k.aktion).toBe(true);
  });
  it('Lebensraub heilt, Kreis der Heilung heilt alle in der Nähe', () => {
    const a = { ...spielerTeilnehmer(held({ klasse: 'beschwoerer', skills: ['lebensraub'] }), { x: 3, y: 5 }), leben: 5 };
    const g = wicht(1, 3, 4);
    expect(kampfAuswerten([start([a, g]), treffer(a, g, 'lebensraub', { schaden: 8 })])!.teilnehmer[0].leben).toBe(9);
    const h = { ...spielerTeilnehmer(held({ klasse: 'heiler', skills: ['kreis_der_heilung'] }), { x: 3, y: 5 }), leben: 5 };
    const v = { ...spielerTeilnehmer(held({ id: 'b' }), { x: 4, y: 5 }), leben: 0 };
    const k = kampfAuswerten([start([h, v, g]), ev({ art: 'heilen', wer: h.id, ziel: h.id, wurf: 3, menge: 6, skill: 'kreis_der_heilung' })])!;
    expect(k.teilnehmer.slice(0, 2).map((t) => t.leben)).toEqual([11, 6]);
  });
  it('passive Boni wirken auf Waffe, Verteidigung und Mana', () => {
    const ohne = spielerTeilnehmer(held({ klasse: 'bogenschuetze' }), { x: 0, y: 0 });
    const mit = spielerTeilnehmer(held({ klasse: 'bogenschuetze', skills: ['jagdinstinkt', 'falkenauge'] }), { x: 0, y: 0 });
    expect(mit.angriff).toMatchObject({ reichweite: ohne.angriff.reichweite + 1, bonus: ohne.angriff.bonus + 1, schadenBonus: ohne.angriff.schadenBonus + 1 });
    const m = held({ klasse: 'magier' });
    const q = held({ klasse: 'magier', skills: ['manaquelle'] });
    expect(abgeleitet(q, gesamtWerte(q)).mana).toBe(abgeleitet(m, gesamtWerte(m)).mana + 10);
  });
});

describe('Fertige Gegenstände', () => {
  it('IDs und Namen eindeutig, Skills und Beschreibung vorhanden', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(new Set(ITEMS.map((i) => i.name)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      if (i.skill) expect(skillNachId(i.skill)?.wirkung.typ, i.id).not.toBe('passiv');
      if (i.typ !== 'sonstiges' || i.hinweis || i.verbrauch) expect(itemBeschreibung(i), i.id).not.toBe('');
      if (i.typ !== 'sonstiges') expect(KLASSEN.some((k) => darfTragen(k.id, i)), i.id).toBe(true);
    }
  });
  it('Schmuck darf jeder tragen; Skill aus dem Ring geht ohne Mana einmal pro Kampf', () => {
    const c = held({ inventar: ['funkenring'], ausruestung: { schmuck: 'funkenring' } });
    expect(passendFuer(c, 'schmuck')).toHaveLength(1);
    expect(angelegt(c).schmuck?.name).toBe('Funkenring');
    const a = spielerTeilnehmer(c, { x: 3, y: 5 });
    const g = wicht(1, 3, 4);
    const sk = skillNachId('funkenschlag')!;
    const k0 = kampfAuswerten([start([a, g])])!;
    expect(skillMoeglich(k0, k0.teilnehmer[0], sk)).toBe(true);
    const k1 = kampfAuswerten([start([a, g]), treffer(a, g, 'funkenschlag')])!;
    expect(skillMoeglich(k1, k1.teilnehmer[0], sk)).toBe(false);
  });
});
