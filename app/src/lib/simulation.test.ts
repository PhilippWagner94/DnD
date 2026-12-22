import { describe, expect, it } from 'vitest';
import { szeneNachId } from '../data/missionen';
import { GLOCKE } from '../data/missionen/glocke';
import { SUDEKI } from '../data/missionen/sudeki';
import { kampfAuswerten, zufallAus } from './kampf';
import { missionSimulieren, simAufstieg, simHeld, szenenKampf } from './simulation';
import { stufe } from './werte';

// Spielt Mission 1 automatisch durch. Ausführliche Tabelle: SIM=1 npx vitest run src/lib/simulation.test.ts

describe('Simulation', () => {
  it('das Ereignis-Log der Simulation ergibt mit den echten Kampfregeln denselben Endstand', () => {
    for (let i = 0; i < 80; i++) {
      const z = zufallAus(i + 1);
      const kaempfe = [...GLOCKE.szenen, ...SUDEKI.szenen].filter((s) => s.typ === 'kampf');
      const r = szenenKampf(kaempfe[i % kaempfe.length], [0, 1, 2, 3].map((n) => simAufstieg({ ...simHeld(`h${n}`, z), level: 1 + (i % 7) })), [], z);
      const echt = kampfAuswerten(r.ereignisse)!;
      expect(echt.teilnehmer.map((t) => [t.id, t.leben, t.x, t.y])).toEqual(r.teilnehmer.map((t) => [t.id, t.leben, t.x, t.y]));
    }
  });

  it('jede Szene und jede Entscheidung kommt vor, jeder Durchgang endet mit 3 bis 4 Kämpfen', () => {
    const szenen = new Set<string>();
    const merker = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const l = missionSimulieren(GLOCKE, 3 + (i % 3), zufallAus(i * 31 + 5));
      l.weg.forEach((s) => szenen.add(s));
      l.merker.forEach((m) => merker.add(m));
      expect(l.weg.at(-1)).toBe('heimkehr');
      expect(l.kaempfe.length).toBeGreaterThanOrEqual(3);
      expect(l.kaempfe.length).toBeLessThanOrEqual(4);
    }
    expect([...szenen].sort()).toEqual(GLOCKE.szenen.map((s) => s.id).sort());
    const alle = GLOCKE.szenen.flatMap((s) => [...(s.entscheidungen ?? []).flatMap((e) => e.optionen.map((o) => o.merker)), ...(s.wahl ?? []).flatMap((w) => w.merker ?? [])]);
    expect([...merker].sort()).toEqual([...alle].sort());
  });

  it('Kämpfe sind schaffbar, das Finale ist spannend, am Ende steht Level 3 bis 5', () => {
    const viele = !!process.env.SIM;
    for (const anzahl of [3, 4, 5]) {
      const st: Record<string, { n: number; sieg: number; runden: number; boden: number; level: number }> = {};
      const N = viele ? 1000 : 120;
      let level = 0;
      for (let i = 0; i < N; i++) {
        const l = missionSimulieren(GLOCKE, anzahl, zufallAus(i * 97 + anzahl));
        level += stufe(l.helden[0]);
        for (const k of l.kaempfe) {
          const s = (st[k.szene] ??= { n: 0, sieg: 0, runden: 0, boden: 0, level: 0 });
          s.n++;
          s.sieg += Number(k.sieg);
          s.runden += k.runden;
          s.boden += k.amBoden;
          s.level += k.level;
        }
      }
      expect(level / N).toBeGreaterThan(3);
      expect(level / N).toBeLessThan(5);
      for (const [id, s] of Object.entries(st)) {
        expect(szeneNachId(GLOCKE, id)).toBeDefined();
        expect(s.sieg / s.n, `${id} mit ${anzahl}`).toBeGreaterThan(0.6);
        expect(s.runden / s.n, `${id} mit ${anzahl}`).toBeLessThan(10);
        if (viele) console.log(`${anzahl} Spieler | ${id} | Siege ${Math.round((100 * s.sieg) / s.n)} % | Runden ${(s.runden / s.n).toFixed(1)} | am Boden ${(s.boden / s.n).toFixed(1)} | Level ${(s.level / s.n).toFixed(1)}`);
      }
      if (viele) console.log(`${anzahl} Spieler | Endlevel ${(level / N).toFixed(1)}`);
    }
  }, 200000);
});
