import { describe, expect, it } from 'vitest';
import { istLanSignal, signalOffen, zerlegen, zusammensetzer, type LanNachricht } from './lan';

describe('WLAN-Nachrichten', () => {
  it('kleine Nachrichten gehen am Stück, große in Teilen, auch in falscher Reihenfolge', () => {
    const klein: LanNachricht = { typ: 'ping' };
    expect(zerlegen(JSON.stringify(klein), 'a')).toHaveLength(1);
    const gross: LanNachricht = { typ: 'daten', daten: { art: 'charaktere', charaktere: [{ id: 'x', name: 'ü'.repeat(40_000) } as never] } };
    const teile = zerlegen(JSON.stringify(gross), 'b', 10_000);
    expect(teile.length).toBeGreaterThan(3);
    const z = zusammensetzer();
    const ergebnisse = [...teile].reverse().map(z);
    expect(ergebnisse.slice(0, -1).every((e) => e === null)).toBe(true);
    expect(ergebnisse.at(-1)).toEqual(gross);
  });
  it('Unsinn wird ignoriert', () => {
    const z = zusammensetzer();
    expect(z('kein json')).toBeNull();
    expect(z('{"typ":"boese"}')).toBeNull();
    expect(z('{"typ":"ping"}')).toEqual({ typ: 'ping' });
  });
  it('Verbindungsangebote: nur frische ohne Antwort sind offen', () => {
    const s = { format: 'dnd-lan' as const, version: 1 as const, von: 'g', name: 'A', versuch: 'v', zeit: new Date(1000).toISOString(), angebot: 'sdp' };
    expect(istLanSignal(s)).toBe(true);
    expect(istLanSignal({})).toBe(false);
    expect(signalOffen(s, 2000)).toBe(true);
    expect(signalOffen(s, 1000 + 120_000)).toBe(false);
    expect(signalOffen({ ...s, antwort: 'x' }, 2000)).toBe(false);
  });
});
