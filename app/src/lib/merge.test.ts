import { describe, expect, it } from 'vitest';
import { grabsteineAufraeumen, neuere, wuerfeZusammenfuehren, zusammenfuehrenNachId } from './merge';
import type { Basis, Wurf } from './typen';

const b = (id: string, geaendert: string, von = 'g1', extra: Partial<Basis> = {}): Basis & { wert?: string } => ({
  id,
  geaendert,
  geaendertVon: von,
  ...extra,
});

describe('neuere', () => {
  it('nimmt die spätere Änderung', () => {
    const alt = b('a', '2026-12-15T10:00:00Z');
    const neu = b('a', '2026-12-15T11:00:00Z');
    expect(neuere(alt, neu)).toBe(neu);
    expect(neuere(neu, alt)).toBe(neu);
  });
  it('gleicher Zeitstempel: alle Geräte entscheiden gleich', () => {
    const x = b('a', '2026-12-15T10:00:00Z', 'g1');
    const y = b('a', '2026-12-15T10:00:00Z', 'g2');
    expect(neuere(x, y)).toBe(y);
    expect(neuere(y, x)).toBe(y);
  });
  it('eine Seite fehlt', () => {
    const x = b('a', '2026-12-15T10:00:00Z');
    expect(neuere(null, x)).toBe(x);
    expect(neuere(x, undefined)).toBe(x);
    expect(neuere(null, null)).toBeNull();
  });
});

describe('zusammenfuehrenNachId (beide Handys gleichzeitig)', () => {
  it('neue Einträge von beiden Seiten bleiben erhalten', () => {
    const e = zusammenfuehrenNachId([b('a', '2026-12-15T10:00:00Z')], [b('b', '2026-12-15T10:00:00Z')]);
    expect(e.liste.map((x) => x.id)).toEqual(['a', 'b']);
    expect(e.neu).toBe(1);
  });
  it('neuere Fassung gewinnt, unabhängig von der Seite', () => {
    const lokal = [b('a', '2026-12-15T10:00:00Z', 'g1', { wert: 'lokal' } as never)];
    const fern = [b('a', '2026-12-15T12:00:00Z', 'g2', { wert: 'fern' } as never)];
    const e = zusammenfuehrenNachId(lokal, fern);
    expect((e.liste[0] as { wert?: string }).wert).toBe('fern');
    expect(e.geaendert).toBe(1);
    expect(zusammenfuehrenNachId(fern, lokal).geaendert).toBe(0);
  });
  it('Grabstein setzt sich durch, wenn er neuer ist', () => {
    const e = zusammenfuehrenNachId([b('a', '2026-12-15T10:00:00Z')], [b('a', '2026-12-15T11:00:00Z', 'g2', { geloescht: true })]);
    expect(e.liste[0].geloescht).toBe(true);
  });
  it('alte Grabsteine werden aufgeräumt, frische bleiben', () => {
    const liste = [
      b('alt', '2026-09-01T00:00:00Z', 'g1', { geloescht: true }),
      b('frisch', '2026-12-14T00:00:00Z', 'g1', { geloescht: true }),
      b('lebt', '2026-01-01T00:00:00Z'),
    ];
    expect(grabsteineAufraeumen(liste, new Date('2026-12-15T00:00:00Z')).map((x) => x.id)).toEqual(['frisch', 'lebt']);
  });
});

describe('wuerfeZusammenfuehren', () => {
  const w = (id: string, zeit: string): Wurf => ({ id, zeit, missionId: 'sudeki', wer: 'c1', name: 'Lyra', wuerfel: 'W20', ergebnis: 12 });
  it('Vereinigung ohne Doppelte, nach Zeit sortiert', () => {
    const a = [w('1', '2026-12-15T10:00:01Z'), w('3', '2026-12-15T10:00:03Z')];
    const c = [w('2', '2026-12-15T10:00:02Z'), w('3', '2026-12-15T10:00:03Z')];
    expect(wuerfeZusammenfuehren(a, c).map((x) => x.id)).toEqual(['1', '2', '3']);
  });
  it('ein Wurf wird nie überschrieben (erste Fassung bleibt)', () => {
    const echt = { ...w('1', '2026-12-15T10:00:01Z'), ergebnis: 3 };
    const nachgewuerfelt = { ...echt, ergebnis: 20 };
    expect(wuerfeZusammenfuehren([echt], [nachgewuerfelt])[0].ergebnis).toBe(3);
  });
});
