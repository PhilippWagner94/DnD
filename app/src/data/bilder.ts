import type { Geschlecht, VolkId } from '../lib/typen';
import { VOELKER } from './voelker';

// Verzeichnis der Figurenbilder in public/icons/ (Ganzkörper, 1024 × 1024, erzeugt mit Meshy,
// siehe docs/MESHY-PROMPTS.md). Pfade sind relativ zum Base-Pfad der App.

export type GegnerId = 'raeuber_nahkampf' | 'raeuber_fernkampf' | 'schwertrobbe' | 'yeti' | 'wurzelwicht' | 'nebelwolf' | 'moosgolem' | 'hollerkoenig' | 'glockenschatten';

export const GEGNER: Record<GegnerId, { name: string; datei: string; /** Mitte (x, y in %) und Vergrößerung für runde Figuren, wenn der Kopf nicht oben in der Mitte ist */ ausschnitt?: [number, number, number]; ohneBild?: { symbol: string; farbe: string } }> = {
  raeuber_nahkampf: { name: 'Räuber (Nahkampf)', datei: 'gegner_raeuber_nahkampf.png' },
  raeuber_fernkampf: { name: 'Räuber (Fernkampf)', datei: 'gegner_raeuber_fernkampf.png' },
  schwertrobbe: { name: 'Schwertrobbe', datei: 'gegner_schwertrobbe.png' },
  yeti: { name: 'Yeti', datei: 'gegner_yeti.png' },
  // Mission 1. Fehlt ein Bild noch, zeigt `ohneBild: { symbol, farbe }` so lange einen Platzhalter.
  wurzelwicht: { name: 'Wurzelwicht', datei: 'gegner_wurzelwicht.png', ausschnitt: [63, 38, 2] },
  nebelwolf: { name: 'Nebelwolf', datei: 'gegner_nebelwolf.png', ausschnitt: [29, 28, 2.2] },
  moosgolem: { name: 'Moosgolem', datei: 'gegner_moosgolem.png', ausschnitt: [60, 30, 1.9] },
  hollerkoenig: { name: 'Hollerkönig', datei: 'gegner_hollerkoenig.png', ausschnitt: [49, 36, 1.6] },
  glockenschatten: { name: 'Glockenschatten', datei: 'gegner_glockenschatten.png', ausschnitt: [50, 45, 1.4] },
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

/** Bildausschnitt für runde Figuren; ohne Angabe gilt der Ausschnitt aus dem CSS (Kopf oben in der Mitte). */
export function ausschnittStil(datei: string): { transform: string; transformOrigin: string; objectPosition: string } | undefined {
  const a = Object.values(GEGNER).find((g) => g.datei === datei)?.ausschnitt;
  if (!a) return undefined;
  const [x, y, zoom] = a;
  return { transformOrigin: '0 0', objectPosition: '50% 50%', transform: `translate(${50 - x * zoom}%, ${50 - y * zoom}%) scale(${zoom})` };
}
