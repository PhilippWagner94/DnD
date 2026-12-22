import { describe, expect, it } from 'vitest';
import { ITEMS } from '../data/items';
import { angelegt, anlegen, ausruestungBoni, inventarEintraege, itemSkills } from './ausruestung';
import { belohnungErstellen } from './belohnung';
import { auswahlAusItem, EIGEN_START, eigenesItemBauen } from './eigenesItem';
import { gegenstandBenutzen, geschenkeUebernehmen, verschenken } from './inventar';
import { spielerTeilnehmer } from './kampf';
import type { Charakter } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

function held(teil: Partial<Charakter> = {}): Charakter {
  return { id: 'c1', geaendert: 'x', geaendertVon: 'g1', name: 'Grok', istTest: false, level: 1, ep: 0, missionen: [], volk: 'mensch', geschlecht: 'm', klasse: 'krieger', ...teil };
}

describe('Eigene Gegenstände', () => {
  it('baut Waffe, Rüstung mit Aura und Verbrauch', () => {
    expect(eigenesItemBauen('Stein', EIGEN_START, 'x')).toBeUndefined();
    const w = eigenesItemBauen('Feuerklinge', { ...EIGEN_START, platz: 'waffe', wuerfel: 'W8', element: 'feuer', skill: 'wuchtschlag' }, 'e1');
    expect(w).toMatchObject({ typ: 'waffe', wuerfel: 'W8', element: 'feuer', skill: 'wuchtschlag', eigen: true });
    const h = eigenesItemBauen('Eiskrone', { ...EIGEN_START, platz: 'kopf', ruestung: 1, element: 'wasser', boni: { intelligenz: 2 } }, 'e2');
    expect(h).toMatchObject({ typ: 'ruestung', slot: 'kopf', resistenzen: ['wasser'], boni: { intelligenz: 2 } });
    const t = eigenesItemBauen('Bärentrank', { ...EIGEN_START, platz: 'verbrauch', leben: 4, bonusStat: 'staerke', bonusWert: 1 }, 'e3');
    expect(t).toMatchObject({ typ: 'sonstiges', verbrauch: { leben: 4, stat: 'staerke', wert: 1 } });
  });

  it('wirkt angelegt: Stat-Bonus, Skill im Kampf, jede Klasse darf tragen', () => {
    const krone = eigenesItemBauen('Eiskrone', { ...EIGEN_START, platz: 'kopf', boni: { intelligenz: 2 }, skill: 'feuerball' }, 'e2')!;
    const b = belohnungErstellen({ art: 'gegenstand', gegenstand: 'Eiskrone', item: krone }, 'b1', 'sl');
    const c = anlegen(held({ belohnungen: [b] }), 'kopf', 'e2');
    expect(angelegt(c).kopf?.name).toBe('Eiskrone');
    expect(ausruestungBoni(c)).toEqual({ intelligenz: 2 });
    expect(gesamtWerte(c).intelligenz).toBe(gesamtWerte(held()).intelligenz + 2);
    expect(itemSkills(c).map((s) => s.id)).toEqual(['feuerball']);
    expect(spielerTeilnehmer(c, { x: 0, y: 0 }).skills).toContain('feuerball');
  });
});

describe('Inventar: Benutzen und Handel', () => {
  it('Heiltrank heilt und ist danach weg', () => {
    const c = held({ inventar: ['heiltrank'], leben: 3 });
    const r = gegenstandBenutzen(c, 'inv:0', 'f1')!;
    expect(r.c.leben).toBe(Math.min(11, abgeleitet(c, gesamtWerte(c)).leben));
    expect(inventarEintraege(r.c).some((e) => e.schluessel === 'heiltrank')).toBe(false);
    expect(gegenstandBenutzen(r.c, 'inv:0', 'f2')).toBeNull();
  });

  it('verschenkt: Gegenstand weg beim Geber, Empfänger übernimmt ihn genau einmal', () => {
    const geber = held();
    const schwert = inventarEintraege(geber).find((e) => e.schluessel === 'schwert')!;
    const neuGeber = verschenken(geber, schwert, 'c2', 'g1');
    expect(inventarEintraege(neuGeber).some((e) => e.schluessel === 'schwert')).toBe(false);
    expect(angelegt(neuGeber).waffe).toBeUndefined();
    const nehmer = held({ id: 'c2', name: 'Lyra', klasse: 'schurke' });
    const n1 = geschenkeUebernehmen(nehmer, [neuGeber, nehmer]);
    expect(inventarEintraege(n1).filter((e) => e.schluessel === 'schwert')).toHaveLength(1);
    expect(n1.belohnungen?.[0].grund).toBe('Geschenk von Grok');
    expect(geschenkeUebernehmen(n1, [neuGeber, n1])).toBe(n1);
  });
});

describe('Vorhandene Gegenstände anpassen', () => {
  it('startet mit den festen Werten und behält Zweihand, Nachladen und Klassenregel', () => {
    for (const i of ITEMS.filter((x) => x.typ !== 'sonstiges')) {
      const { hinweis: _h, ...fest } = i;
      expect(eigenesItemBauen(i.name, auswahlAusItem(i), i.id, i), i.id).toEqual(fest);
    }
  });
  it('mehrere Stat-Boni und mehr Schaden', () => {
    const axt = ITEMS.find((i) => i.id === 'axt')!;
    const neu = eigenesItemBauen('Runenaxt', { ...auswahlAusItem(axt), schadenBonus: 3, boni: { staerke: 2, glauben: -1, geschick: 0 } }, 'x', axt);
    expect(neu).toMatchObject({ name: 'Runenaxt', bonus: 3, boni: { staerke: 2, glauben: -1 } });
    expect(neu!.boni).not.toHaveProperty('geschick');
  });
});
