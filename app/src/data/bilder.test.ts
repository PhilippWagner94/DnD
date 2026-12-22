import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alleBildDateien, FIGUREN, figurDatei, GEGNER } from './bilder';

const ORDNER = new URL('../../public/icons/', import.meta.url);

describe('Bilderverzeichnis', () => {
  it('jede Zuordnung zeigt auf eine vorhandene Datei', () => {
    for (const d of alleBildDateien()) expect(existsSync(new URL(d, ORDNER)), d).toBe(true);
  });
  it('jede Datei im Ordner ist zugeordnet und hat keine doppelte Endung', () => {
    const dateien = readdirSync(ORDNER).filter((d) => d.endsWith('.png'));
    expect(dateien.filter((d) => d.endsWith('.png.png'))).toEqual([]);
    expect(dateien.sort()).toEqual(alleBildDateien().sort());
  });
  it('zu jedem Bild gibt es eine kleine Vorschau', () => {
    for (const d of alleBildDateien()) expect(existsSync(new URL(`klein/${d.replace('.png', '.webp')}`, ORDNER)), d).toBe(true);
  });
  it('8 Völker × 2 Geschlechter und 9 Gegner', () => {
    expect(Object.keys(FIGUREN)).toHaveLength(8);
    expect(Object.keys(GEGNER)).toHaveLength(9);
    expect(figurDatei('elf', 'w')).toBe('elf_w.png');
  });
});
