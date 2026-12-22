import { describe, expect, it } from 'vitest';
import { szeneNachId } from '../data/missionen';
import { GLOCKE } from '../data/missionen/glocke';
import { SUDEKI } from '../data/missionen/sudeki';
import { charakterZusammenfuehren } from './charaktere';
import { inventarEintraege } from './ausruestung';
import { belohnungErstellen, neueBelohnungen } from './belohnung';
import { geschenkeUebernehmen, verschenken } from './inventar';
import { kampfGruppen, merkerSetzen, probeSchwierigkeit, szenenText, wahlPasst } from './mission';
import { geltendeBelohnungen, neustartAusfuehren } from './neustart';
import { neuerSpielstand, spielstandZusammenfuehren, szeneFreigeben } from './spielstand';
import { lebenAnrechnen, nachAbstiegKorrigieren } from './team';
import type { Charakter } from './typen';
import { aktiveEffekte, gesamtEp, punkteUebrig, stufe } from './werte';

const szene = (id: string) => szeneNachId(GLOCKE, id)!;
const T = (s: number) => new Date(Date.UTC(2026, 11, 22, 19, 0, s));
let n = 0;
const id = () => `i${++n}`;

describe('Entscheidungen wirken weiter', () => {
  it('Szenentext bekommt Zusätze, Hinweise nur für die Spielleitung bleiben draußen', () => {
    expect(szenenText(szene('auftrag'), [])).toBe(szene('auftrag').vorlesetext);
    expect(szenenText(szene('auftrag'), ['josk-geholfen'])).toContain('Josk und drückt');
    expect(szenenText(szene('tor'), ['runa-vertraut'])).not.toContain('Tipp');
  });
  it('Pakt wird durch gute Entscheidungen leichter, durch Fesseln schwerer', () => {
    const p = szene('pakt').proben![0];
    expect(probeSchwierigkeit(p, []).wert).toBe(16);
    expect(probeSchwierigkeit(p, ['runa-vertraut']).wert).toBe(12);
    expect(probeSchwierigkeit(p, ['runa-vertraut', 'odo-gut', 'quelle-opfer']).wert).toBe(8);
    expect(probeSchwierigkeit(p, ['runa-gefesselt'])).toEqual({ wert: 20, gruende: ['Ihr habt Runa gefesselt (+4)'] });
  });
  it('Gegner hängen an Spielerzahl und Entscheidungen', () => {
    const zahl = (s: string, m: string[], sp: number) => kampfGruppen(szene(s), m, sp).map((g) => g.anzahl);
    expect([3, 4, 5].map((x) => zahl('kampf-feld', [], x)[0])).toEqual([4, 5, 7]);
    expect(zahl('kampf-feld', ['leute-gerettet'], 3)).toEqual([5]);
    expect(zahl('kampf-woelfe', ['woelfe-gelockt'], 3)).toEqual([2]);
    const golem = kampfGruppen(szene('kampf-golem'), ['krall-zurueck'], 3);
    expect(golem.map((g) => g.gegner)).toContain('raeuber_nahkampf');
    const voll = kampfGruppen(szene('kampf-schatten'), [], 3)[0].leben;
    expect(kampfGruppen(szene('kampf-schatten'), ['pakt'], 3)[0].leben).toBe(Math.round(voll * 0.75));
    expect(kampfGruppen(szene('kampf-schatten'), [], 5)[0].leben).toBeGreaterThan(voll);
  });
  it('gewählter Weg setzt den Merker und schaltet das passende Ende frei', () => {
    let s = { ...neuerSpielstand(GLOCKE, 'sl', id, T(0)), szeneId: 'pakt' };
    s = szeneFreigeben(s, GLOCKE, 'kampf-schatten', 'sl', id(), T(1)) as typeof s;
    expect(s.merker).toEqual(['pakt']);
    expect(s.erzaehlung.at(-1)!.text).toContain('nehmen wir zusammen');
    const w = szene('kampf-schatten').wahl!;
    expect(w.filter((x) => wahlPasst(x, s.merker)).map((x) => x.ziel)).toEqual(['ende-pakt']);
  });
  it('Neubeginn ersetzt den alten Durchgang, auch beim Abgleich', () => {
    const alt = merkerSetzen(neuerSpielstand(GLOCKE, 'sl', id, T(0)), 'josk-geholfen', 'sl', T(50));
    const neu = neuerSpielstand(GLOCKE, 'sl', id, T(10));
    expect(spielstandZusammenfuehren(alt, neu)).toBe(neu);
    expect(spielstandZusammenfuehren(neu, alt)).toBe(neu);
    // Spielstände vor 0.13.0 haben kein `start`
    const { start: _s, ...uralt } = neuerSpielstand(SUDEKI, 'sl', id, T(0));
    expect(spielstandZusammenfuehren(uralt, { ...uralt, geaendert: 'z' })!.geaendert).toBe('z');
  });
});

describe('Neustart nach dem Tutorial', () => {
  const vor = (e: Parameters<typeof belohnungErstellen>[0], s: number) => belohnungErstellen(e, id(), 'sl', T(s));
  const c: Charakter = {
    id: 'c1', geaendert: 'a', geaendertVon: 'g', name: 'Lyra', istTest: false, level: 1, ep: 0, missionen: [], volk: 'elf', geschlecht: 'w', klasse: 'magier',
    punkte: { intelligenz: 6, ausdauer: 10 }, skills: ['feuerball', 'eislanze'], leben: 3, ausruestung: { waffe: 'frostdolch' }, abgegeben: ['start:stab:0'],
    effekte: [{ id: 'x', stat: 'staerke', wert: 2, dauer: 'naechsterKampf', zeit: T(1).toISOString() }],
    belohnungen: [
      vor({ art: 'ep', wert: 300 }, 1), vor({ art: 'gegenstand', gegenstand: 'Frostdolch' }, 2), vor({ art: 'stat', stat: 'staerke', wert: 3, dauer: 'dauerhaft' }, 3), vor({ art: 'leben', wert: -9 }, 4),
      vor({ art: 'neustart' }, 10),
    ],
  };
  const fertig = nachAbstiegKorrigieren(lebenAnrechnen(neustartAusfuehren(c)));
  it('Level 1, Startausrüstung, volles Leben, 10 Punkte', () => {
    expect(stufe(fertig)).toBe(1);
    expect(gesamtEp(fertig)).toBe(0);
    expect(fertig.skills).toEqual([]);
    expect(inventarEintraege(fertig).map((e) => e.schluessel)).toEqual(['stab', 'robe']);
    expect(aktiveEffekte(fertig)).toEqual([]);
    expect(fertig.leben).toBeUndefined();
    expect(punkteUebrig(fertig)).toBe(0);
    expect(neueBelohnungen(fertig, new Set()).map((b) => b.art)).toEqual(['neustart']);
  });
  it('läuft nur einmal; was danach kommt, zählt', () => {
    const spaeter = { ...fertig, skills: ['feuerball'], belohnungen: [...fertig.belohnungen!, vor({ art: 'ep', wert: 120 }, 20)] };
    expect(neustartAusfuehren(spaeter)).toBe(spaeter);
    expect(stufe(spaeter)).toBe(2);
  });
  it('Abgleich mit einer alten Fassung bringt nichts zurück', () => {
    const m = charakterZusammenfuehren({ ...fertig, geaendert: 'b' }, { ...c, belohnungen: c.belohnungen!.slice(0, 4) })!;
    expect(geltendeBelohnungen(m)).toEqual([]);
    expect(stufe(m)).toBe(1);
    expect(aktiveEffekte(m)).toEqual([]);
  });
  it('alte Geschenke von Mitspielern zählen nicht mehr', () => {
    const grok: Charakter = { ...c, id: 'c2', name: 'Grok', belohnungen: [], abgegeben: [] };
    const geschenkt = verschenken(grok, inventarEintraege(grok)[0], 'c1', 'g1', T(5));
    expect(inventarEintraege(geschenkeUebernehmen(fertig, [geschenkt])).map((e) => e.schluessel)).toEqual(['stab', 'robe']);
  });
});
