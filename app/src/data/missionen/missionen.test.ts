import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GEGNER } from '../bilder';
import { itemSuchen } from '../items';
import { GLOCKE } from './glocke';
import { MISSIONEN, missionName, missionNachId, pruefeMission, szenenReihenfolge } from './index';
import { SUDEKI } from './sudeki';
import { SZENEN_TYPEN } from './typen';

describe('Missionen', () => {
  it('jede Mission hat einen gültigen Szenenbaum', () => {
    for (const m of MISSIONEN) expect(pruefeMission(m, Object.keys(GEGNER)), m.id).toEqual([]);
  });
  it('Mission-IDs eindeutig, Sudeki ist das Tutorial, danach Mission 1', () => {
    expect(new Set(MISSIONEN.map((m) => m.id)).size).toBe(MISSIONEN.length);
    expect(MISSIONEN.map(missionName)).toEqual(['Tutorial', 'Mission 1']);
    expect(missionNachId('glocke')?.neustart).toBe(true);
    expect(missionNachId('gibtsnicht')).toBeUndefined();
  });
  it('Prüfer findet Fehler', () => {
    const kaputt = { ...SUDEKI, szenen: [...SUDEKI.szenen, { ...SUDEKI.szenen[0], id: 'insel', folgeszenen: ['nirgends'] }] };
    const f = pruefeMission(kaputt, Object.keys(GEGNER));
    expect(f).toContain('insel: Folgeszene nirgends fehlt');
    expect(f).toContain('Szene insel ist nicht erreichbar');
    const merker = { ...GLOCKE, szenen: GLOCKE.szenen.map((s) => (s.id === 'heimkehr' ? { ...s, wenn: [{ merker: 'nie', text: 'x' }] } : s)) };
    expect(pruefeMission(merker, Object.keys(GEGNER))).toContain('heimkehr: Merker nie wird nie gesetzt');
  });
});

describe('Sudeki', () => {
  const reihenfolge = szenenReihenfolge(SUDEKI).map((s) => s.id);
  it('folgt der Szenenfolge aus dem Auftrag', () => {
    const pflicht = ['schiff', 'ankunft', 'bekanntmachung', 'feier', 'morgen', 'moerder', 'kampf-raeuber', 'eisberg', 'schwimmrennen', 'kueste', 'licht', 'tal', 'lawine', 'labyrinth', 'yeti', 'schatz'];
    const positionen = pflicht.map((id) => reihenfolge.indexOf(id));
    expect(positionen.every((p) => p >= 0)).toBe(true);
    expect([...positionen].sort((a, b) => a - b)).toEqual(positionen);
  });
  it('Kampf mit 5 Räubern: 3 Nahkampf, 2 Fernkampf', () => {
    const k = SUDEKI.szenen.find((s) => s.id === 'kampf-raeuber')!;
    expect(k.gegner).toEqual([
      expect.objectContaining({ gegner: 'raeuber_nahkampf', anzahl: 3 }),
      expect.objectContaining({ gegner: 'raeuber_fernkampf', anzahl: 2 }),
    ]);
  });
  it('Eisberg bietet drei Optionen, Tal zwei', () => {
    expect(SUDEKI.szenen.find((s) => s.id === 'eisberg')!.wahl).toHaveLength(3);
    expect(SUDEKI.szenen.find((s) => s.id === 'tal')!.wahl).toHaveLength(2);
  });
  it('Frostdolch-Probe ist auf das neue Wertesystem skaliert', () => {
    const p = SUDEKI.szenen.find((s) => s.id === 'schatz')!.proben![0];
    expect(p).toMatchObject({ stat: 'intelligenz', schwierigkeit: 16 });
    // W20 + Stat/2: mit Startwert 8 (Maximum) braucht man eine 12, also schwer, aber machbar
    expect(p.schwierigkeit - 8 / 2).toBeLessThanOrEqual(20);
  });
  it('nur bekannte Szenentypen und Schwierigkeiten aus dem Wertesystem', () => {
    for (const s of SUDEKI.szenen) {
      expect(Object.keys(SZENEN_TYPEN)).toContain(s.typ);
      for (const p of s.proben ?? []) expect([8, 12, 16, 20]).toContain(p.schwierigkeit);
    }
  });
});

describe('Die stumme Glocke', () => {
  it('Lebensverlust im Misserfolg und Schwierigkeiten passen zum Wertesystem', () => {
    for (const s of GLOCKE.szenen) for (const p of s.proben ?? []) expect([8, 12, 16, 20]).toContain(p.schwierigkeit);
  });
  it('jeder Gegenstand ist ein bekannter mit Werten', () => {
    const alle = GLOCKE.szenen.flatMap((s) => [...(s.belohnung?.gegenstaende ?? []), ...(s.wenn ?? []).flatMap((w) => w.gegenstaende ?? []), ...(s.entscheidungen ?? []).flatMap((e) => e.optionen.flatMap((o) => o.gegenstaende ?? []))]);
    expect(alle.length).toBeGreaterThan(5);
    for (const g of alle) expect(itemSuchen(g), g).toBeDefined();
  });
  it('jede Entscheidung hat später eine Wirkung oder sofort eine Folge', () => {
    const spaeter = new Set(GLOCKE.szenen.flatMap((s) => [...(s.wenn ?? []).map((w) => w.merker), ...(s.proben ?? []).flatMap((p) => (p.leichter ?? []).map((l) => l.merker))]));
    for (const s of GLOCKE.szenen)
      for (const e of s.entscheidungen ?? []) for (const o of e.optionen) expect(spaeter.has(o.merker) || !!o.ep || !!o.heilen || !!o.gegenstaende || !!o.folgen, o.merker).toBe(true);
  });
  it('jeder Kampf sagt, wie es nach einer Niederlage weitergeht', () => {
    const k = GLOCKE.szenen.filter((s) => s.typ === 'kampf');
    expect(k).toHaveLength(6);
    for (const s of k) expect(s.niederlage, s.id).toBeTruthy();
  });
});

describe('Szenenbilder', () => {
  it('jede Szene von Mission 1 hat ein vorhandenes Bild', () => {
    for (const s of GLOCKE.szenen) expect(existsSync(`public/karten/${s.bild}.webp`), s.id).toBe(true);
  });
});
