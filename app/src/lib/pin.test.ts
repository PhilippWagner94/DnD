import { describe, expect, it } from 'vitest';
import { pinGueltig, pinHash, pinPruefen } from './pin';

describe('PIN', () => {
  it('4 bis 8 Ziffern', () => {
    expect(pinGueltig('1234')).toBe(true);
    expect(pinGueltig('12345678')).toBe(true);
    expect(pinGueltig('123')).toBe(false);
    expect(pinGueltig('12a4')).toBe(false);
  });
  it('Hash ist stabil, gesalzen und enthält die PIN nicht', async () => {
    const h = await pinHash('4711', 'g1');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain('4711');
    expect(await pinHash('4711', 'g1')).toBe(h);
    expect(await pinHash('4711', 'g2')).not.toBe(h);
  });
  it('Prüfen', async () => {
    const h = await pinHash('4711', 'g1');
    expect(await pinPruefen('4711', 'g1', h)).toBe(true);
    expect(await pinPruefen('0000', 'g1', h)).toBe(false);
    expect(await pinPruefen('4711', 'g1', undefined)).toBe(false);
  });
});
