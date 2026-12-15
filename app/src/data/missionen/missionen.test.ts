import { describe, expect, it } from 'vitest';
import { GEGNER } from '../bilder';
import { MISSIONEN, missionNachId, pruefeMission, szenenReihenfolge } from './index';
import { SUDEKI } from './sudeki';
import { SZENEN_TYPEN } from './typen';

describe('Missionen', () => {
  it('jede Mission hat einen gültigen Szenenbaum', () => {
    for (const m of MISSIONEN) expect(pruefeMission(m, Object.keys(GEGNER)), m.id).toEqual([]);
  });
  it('Mission-IDs eindeutig, Sudeki ist Mission 1', () => {
    expect(new Set(MISSIONEN.map((m) => m.id)).size).toBe(MISSIONEN.length);
    expect(missionNachId('sudeki')?.nummer).toBe(1);
    expect(missionNachId('gibtsnicht')).toBeUndefined();
  });
  it('Prüfer findet Fehler', () => {
    const kaputt = { ...SUDEKI, szenen: [...SUDEKI.szenen, { ...SUDEKI.szenen[0], id: 'insel', folgeszenen: ['nirgends'] }] };
    const f = pruefeMission(kaputt, Object.keys(GEGNER));
    expect(f).toContain('insel: Folgeszene nirgends fehlt');
    expect(f).toContain('Szene insel ist nicht erreichbar');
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
