import type { Geschlecht, VolkId } from '../lib/typen';
import { VOELKER } from './voelker';

// Verzeichnis der Figurenbilder in public/icons/ (Ganzkörper, 1024 × 1024, erzeugt mit Meshy,
// siehe docs/MESHY-PROMPTS.md). Pfade sind relativ zum Base-Pfad der App.

export type GegnerId = 'raeuber_nahkampf' | 'raeuber_fernkampf' | 'schwertrobbe' | 'yeti' | 'wurzelwicht' | 'nebelwolf' | 'moosgolem' | 'hollerkoenig' | 'glockenschatten';

export const GEGNER: Record<GegnerId, { name: string; datei: string; ohneBild?: { symbol: string; farbe: string } }> = {
  raeuber_nahkampf: { name: 'Räuber (Nahkampf)', datei: 'gegner_raeuber_nahkampf.png' },
  raeuber_fernkampf: { name: 'Räuber (Fernkampf)', datei: 'gegner_raeuber_fernkampf.png' },
  schwertrobbe: { name: 'Schwertrobbe', datei: 'gegner_schwertrobbe.png' },
  yeti: { name: 'Yeti', datei: 'gegner_yeti.png' },
  // `ohneBild`: Platzhalter, bis das Bild da ist (Prompts: docs/MESHY-PROMPTS.md, Abschnitt E). Danach die Angabe hier löschen.
  wurzelwicht: { name: 'Wurzelwicht', datei: 'gegner_wurzelwicht.png', ohneBild: { symbol: '🌱', farbe: '#6b4a2a' } },
  nebelwolf: { name: 'Nebelwolf', datei: 'gegner_nebelwolf.png', ohneBild: { symbol: '🐺', farbe: '#4d6b66' } },
  moosgolem: { name: 'Moosgolem', datei: 'gegner_moosgolem.png', ohneBild: { symbol: '🗿', farbe: '#3f5a32' } },
  hollerkoenig: { name: 'Hollerkönig', datei: 'gegner_hollerkoenig.png', ohneBild: { symbol: '🦌', farbe: '#2f5d3a' } },
  glockenschatten: { name: 'Glockenschatten', datei: 'gegner_glockenschatten.png', ohneBild: { symbol: '🔔', farbe: '#2a1f3a' } },
};

/** Dateiname des Porträts für Volk × Geschlecht, z. B. elf_w.png */
export function figurDatei(volk: VolkId, geschlecht: Geschlecht): string {
  return `${volk}_${geschlecht}.png`;
}

/** Alle Figurenbilder (Volk × Geschlecht) als Tabelle. */
export const FIGUREN: Record<VolkId, Record<Geschlecht, string>> = Object.fromEntries(
  VOELKER.map((v) => [v.id, { m: figurDatei(v.id, 'm'), w: figurDatei(v.id, 'w') }]),
) as Record<VolkId, Record<Geschlecht, string>>;

/**
 * URL eines Bildes unter dem Base-Pfad. `klein` (Standard) = Vorschau 384 px WebP aus icons/klein/
 * (erzeugt mit scripts/vorschaubilder.py), `gross` = Original 1024 px PNG.
 */
export function bildUrl(datei: string, groesse: 'klein' | 'gross' = 'klein'): string {
  if (groesse === 'gross') return `${import.meta.env.BASE_URL}icons/${datei}`;
  return `${import.meta.env.BASE_URL}icons/klein/${datei.replace(/\.png$/, '.webp')}`;
}

/** Alle Dateien, die es in public/icons/ geben muss (für den Test). */
export function alleBildDateien(): string[] {
  return [...Object.values(FIGUREN).flatMap((g) => [g.m, g.w]), ...Object.values(GEGNER).filter((g) => !g.ohneBild).map((g) => g.datei)];
}
