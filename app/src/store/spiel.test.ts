import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  // einfacher localStorage für die Stores (Tests laufen ohne Browser)
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
});
import { MISSIONEN } from '../data/missionen';
import { belohnungErstellen } from '../lib/belohnung';
import type { GitHubClient } from '../lib/githubSync';
import { PFADE } from '../lib/githubSync';
import { erzaehlen, neuerSpielstand } from '../lib/spielstand';
import type { Charakter, Spielstand, WunschLog } from '../lib/typen';
import { gesamtEp } from '../lib/werte';
import { belohnungVergeben, hatOffenes, holeSpiel, missionFuerSpiel, spielAbfragen, spielAendern, spielHochladen, wunschSenden } from './spiel';
import { setzeDaten } from './store';

/** Speicher-Repo ohne Netz: nur lesen/aktualisieren, wie sie spiel.ts braucht. */
function repo() {
  const dateien = new Map<string, unknown>();
  let n = 0;
  const c = {
    async lesen(pfad: string) {
      return dateien.has(pfad) ? { status: 'ok', inhalt: structuredClone(dateien.get(pfad)), sha: `s${n}` } : { status: 'fehlt' };
    },
    async aktualisieren(pfad: string, f: (alt: unknown) => unknown) {
      const neu = f(dateien.has(pfad) ? structuredClone(dateien.get(pfad)) : null);
      if (neu === null) return { inhalt: dateien.get(pfad) ?? null, geschrieben: false, versuche: 1 };
      n++;
      dateien.set(pfad, structuredClone(neu));
      return { inhalt: neu, geschrieben: true, versuche: 1 };
    },
  } as unknown as GitHubClient;
  return { c, dateien };
}

const m = MISSIONEN[0];
let i = 0;
const id = () => `id${++i}`;

describe('Spiel-Abgleich', () => {
  it('Spielleitung lädt den Spielstand hoch, Spieler lesen ihn', async () => {
    const { c, dateien } = repo();
    missionFuerSpiel(m.id);
    spielAendern(() => neuerSpielstand(m, 'sl', id));
    expect(hatOffenes()).toBe(true);
    await spielHochladen(c, 'SL');
    expect(hatOffenes()).toBe(false);
    const datei = dateien.get(PFADE.spiel(m.id)) as Spielstand;
    expect(datei.szeneId).toBe(m.startSzene);

    // ein anderes Gerät erzählt weiter → wird übernommen
    dateien.set(PFADE.spiel(m.id), erzaehlen(datei, 'Ein Sturm zieht auf.', [], 'sl', 'e-x', new Date(Date.now() + 1000)));
    await spielAbfragen(c);
    expect(holeSpiel().spielstand?.erzaehlung.at(-1)?.text).toBe('Ein Sturm zieht auf.');
  });

  it('Aktionswünsche werden angehängt, nicht überschrieben', async () => {
    const { c, dateien } = repo();
    dateien.set(PFADE.wuensche(m.id), { format: 'dnd-wuensche', version: 1, wuensche: [{ id: 'alt', zeit: '2026-01-01T00:00:00Z', missionId: m.id, wer: 'x', name: 'X', geraet: 'g', art: 'frei', text: 'alt' }] });
    wunschSenden({ id: 'w1', zeit: new Date().toISOString(), missionId: m.id, wer: 'a', name: 'Ari', geraet: 'g2', art: 'untersuchen', text: 'Treibholz' });
    await spielHochladen(c, 'Ari');
    const log = dateien.get(PFADE.wuensche(m.id)) as WunschLog;
    expect(log.wuensche.map((w) => w.id)).toEqual(['alt', 'w1']);
    expect(holeSpiel().wuensche.map((w) => w.id)).toContain('alt');
  });

  it('Belohnung für fremden Charakter landet in seiner Datei, auch wenn er sich inzwischen geändert hat', async () => {
    const { c, dateien } = repo();
    const fremd = { id: 'c1', name: 'Bo', besitzer: 'anderes-geraet', volk: 'mensch', ep: 0, level: 1, geaendert: '2026-01-01T00:00:00Z' } as unknown as Charakter;
    setzeDaten((d) => ({ ...d, charaktere: [fremd] }));
    // Spieler hat inzwischen EP und einen Namen geändert
    dateien.set(PFADE.charakter('c1'), { format: 'dnd-charakter', version: 1, charakter: { ...fremd, name: 'Bodo', geaendert: '2026-02-01T00:00:00Z' } });
    belohnungVergeben('c1', belohnungErstellen({ art: 'ep', wert: 50 }, 'b1', 'sl'), () => {
      throw new Error('kein eigener Charakter');
    });
    await spielHochladen(c, 'SL');
    const neu = (dateien.get(PFADE.charakter('c1')) as { charakter: Charakter }).charakter;
    expect(neu.name).toBe('Bodo');
    expect(gesamtEp(neu)).toBe(55); // Mensch +10 %
    expect(hatOffenes()).toBe(false);
  });
});
