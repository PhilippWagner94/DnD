import { describe, expect, it } from 'vitest';
import { hinweiseSpielleitung, hinweiseSpieler, privatVerlauf } from './hinweise';
import type { Aktionswunsch, Spielstand } from './typen';

const s: Spielstand = {
  format: 'dnd-spiel',
  version: 1,
  id: 'sp',
  geaendert: 'x',
  geaendertVon: 'g',
  missionId: 'm',
  szeneId: 'a',
  verlauf: ['a'],
  erzaehlung: [
    { id: 'e1', zeit: '2026-12-16T10:00:00Z', art: 'text', text: 'Für alle' },
    { id: 'e2', zeit: '2026-12-16T10:01:00Z', art: 'text', text: 'Psst, nur Lyra', an: ['c1'] },
    { id: 'e3', zeit: '2026-12-16T10:02:00Z', art: 'antwort', text: 'Die Tür klemmt.', wunschId: 'w1' },
  ],
  anfragen: [{ id: 'a1', zeit: '2026-12-16T10:03:00Z', stat: 'staerke', schwierigkeit: 12, anlass: 'Tür aufdrücken', an: ['c1'] }],
  erledigt: ['w1'],
} as Spielstand;
const wuensche: Aktionswunsch[] = [
  { id: 'w1', zeit: '2026-12-16T09:59:00Z', missionId: 'm', wer: 'c1', name: 'Lyra', geraet: 'g1', art: 'benutzen', text: 'Ich öffne die Tür.' },
  { id: 'w2', zeit: '2026-12-16T10:04:00Z', missionId: 'm', wer: 'c2', name: 'Grok', geraet: 'g2', art: 'frei', text: 'Ich singe.' },
];

describe('Hinweise', () => {
  it('Spielleitung: nur offene Wünsche', () => {
    expect(hinweiseSpielleitung(wuensche, s).map((h) => h.id)).toEqual(['w:w2']);
  });
  it('Spieler: Geflüstertes, Antwort und Probe – nichts für andere', () => {
    expect(hinweiseSpieler(s, 'c1', wuensche, []).map((h) => h.titel)).toEqual(['🤫 Nur für dich', '↳ Antwort der Spielleitung', '🎲 Probe angefordert']);
    expect(hinweiseSpieler(s, 'c2', wuensche, [])).toEqual([]);
  });
  it('Team-Tab: alles unter vier Augen, neueste zuerst', () => {
    expect(privatVerlauf(s, 'c1', wuensche).map((e) => e.art)).toEqual(['probe', 'antwort', 'gefluestert', 'wunsch']);
  });
});
