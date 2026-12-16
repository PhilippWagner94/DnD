import { zufallAus } from './kampf';

// Gebietskarte für die freie Erkundung (Wunsch Philipp 16.12.): kein Raster, nur eine grobe Vorstellung des Gebiets.
// Wird aus Art und Seed als Zeichnung (SVG) erzeugt; ein echtes Bild (z. B. von Meshy) kann sie ersetzen.

export type GebietArt = 'meer' | 'kueste' | 'berge' | 'tal' | 'eis' | 'wald' | 'dorf' | 'hoehle';

export const GEBIET_NAME: Record<GebietArt, string> = {
  meer: 'Offenes Meer',
  kueste: 'Küste',
  berge: 'Gebirge',
  tal: 'Tal',
  eis: 'Eisland',
  wald: 'Wald',
  dorf: 'Siedlung',
  hoehle: 'Höhle',
};

/** Art aus dem Szenentext raten (in der Szene fest vorgebbar). */
export function gebietRaten(text: string): GebietArt {
  const t = text.toLowerCase();
  if (/labyrinth|mauern|tal\b|tal /.test(t)) return 'tal';
  if (/kammer|höhle|stollen/.test(t)) return 'hoehle';
  if (/küste|strand|ufer|insel|felsen/.test(t)) return 'kueste';
  if (/pass|berg|hang|lawine|gipfel/.test(t)) return 'berge';
  if (/eis|schnee|gletscher/.test(t)) return 'eis';
  if (/schiff|deck|meer|see|boot|schwimm/.test(t)) return 'meer';
  if (/wald|baum|lichtung/.test(t)) return 'wald';
  if (/dorf|stadt|hütte|markt/.test(t)) return 'dorf';
  return 'kueste';
}

export type Form =
  | { t: 'flaeche'; d: string; farbe: string; rand?: string }
  | { t: 'berg'; x: number; y: number; g: number; schnee: boolean }
  | { t: 'baum'; x: number; y: number; g: number }
  | { t: 'welle'; x: number; y: number }
  | { t: 'fels'; x: number; y: number; g: number }
  | { t: 'haus'; x: number; y: number }
  | { t: 'mauer'; d: string }
  | { t: 'weg'; d: string }
  | { t: 'schiff'; x: number; y: number }
  | { t: 'licht'; x: number; y: number };

export interface Gebiet {
  breite: number;
  hoehe: number;
  grund: string;
  formen: Form[];
  /** Position der Gruppe */
  gruppe: { x: number; y: number };
}

/** Weiche, geschlossene Fläche (Insel, See) um einen Mittelpunkt. */
function blob(z: () => number, cx: number, cy: number, rx: number, ry: number, n = 9): string {
  const p = Array.from({ length: n }, (_, i) => {
    const w = (i / n) * Math.PI * 2;
    const r = 0.75 + z() * 0.45;
    return [cx + Math.cos(w) * rx * r, cy + Math.sin(w) * ry * r];
  });
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${mid(p[n - 1], p[0]).map(Math.round).join(' ')}`;
  for (let i = 0; i < n; i++) {
    const m = mid(p[i], p[(i + 1) % n]);
    d += ` Q${Math.round(p[i][0])} ${Math.round(p[i][1])} ${Math.round(m[0])} ${Math.round(m[1])}`;
  }
  return d + 'Z';
}

/** Geschwungener Weg von unten zur Mitte. */
function weg(z: () => number, von: [number, number], nach: [number, number]): string {
  const mx = (von[0] + nach[0]) / 2 + (z() - 0.5) * 120;
  const my = (von[1] + nach[1]) / 2;
  return `M${von[0]} ${von[1]} Q${Math.round(mx)} ${Math.round(my)} ${nach[0]} ${nach[1]}`;
}

export function gebietErzeugen(art: GebietArt, seed: number): Gebiet {
  const z = zufallAus(seed);
  const B = 360;
  const H = 240;
  const f: Form[] = [];
  const streu = (n: number, x0: number, x1: number, y0: number, y1: number, mach: (x: number, y: number, g: number) => Form) => {
    for (let i = 0; i < n; i++) f.push(mach(Math.round(x0 + z() * (x1 - x0)), Math.round(y0 + z() * (y1 - y0)), 0.7 + z() * 0.6));
  };
  const MEER = '#7fa9b8';
  const LAND = '#d9c89a';
  let grund = '#e8dcb5';
  let gruppe = { x: 180, y: 200 };

  switch (art) {
    case 'meer':
      grund = MEER;
      streu(14, 10, 350, 10, 230, (x, y) => ({ t: 'welle', x, y }));
      f.push({ t: 'flaeche', d: blob(z, 330, 30, 60, 40), farbe: LAND, rand: '#8a7a50' });
      f.push({ t: 'schiff', x: 150, y: 140 });
      gruppe = { x: 150, y: 140 };
      break;
    case 'kueste':
      grund = MEER;
      f.push({ t: 'flaeche', d: blob(z, 220, 90, 190, 120, 11), farbe: LAND, rand: '#8a7a50' });
      streu(8, 10, 120, 150, 230, (x, y) => ({ t: 'welle', x, y }));
      streu(7, 120, 340, 20, 110, (x, y, g) => ({ t: 'berg', x, y, g, schnee: z() < 0.5 }));
      streu(6, 90, 200, 120, 190, (x, y, g) => ({ t: 'fels', x, y, g }));
      f.push({ t: 'weg', d: weg(z, [110, 200], [250, 70]) });
      gruppe = { x: 120, y: 190 };
      break;
    case 'berge':
      grund = '#ddd3b8';
      streu(18, 10, 350, 10, 200, (x, y, g) => ({ t: 'berg', x, y, g, schnee: y < 110 }));
      f.push({ t: 'weg', d: weg(z, [60, 230], [300, 40]) });
      gruppe = { x: 90, y: 200 };
      break;
    case 'tal': {
      grund = '#e6e9ea';
      streu(9, 10, 350, 5, 50, (x, y, g) => ({ t: 'berg', x, y, g, schnee: true }));
      streu(5, 10, 70, 60, 230, (x, y, g) => ({ t: 'berg', x, y, g, schnee: true }));
      streu(5, 290, 350, 60, 230, (x, y, g) => ({ t: 'berg', x, y, g, schnee: true }));
      // Labyrinth aus Mauern in der Talmitte
      let d = '';
      for (let i = 0; i < 14; i++) {
        const x = 110 + Math.round(z() * 140);
        const y = 80 + Math.round(z() * 110);
        d += z() < 0.5 ? `M${x} ${y} h${18 + Math.round(z() * 30)} ` : `M${x} ${y} v${14 + Math.round(z() * 26)} `;
      }
      d += 'M100 70 h160 v130 h-160 Z';
      f.push({ t: 'mauer', d });
      f.push({ t: 'licht', x: 180, y: 135 });
      f.push({ t: 'weg', d: weg(z, [180, 235], [180, 200]) });
      gruppe = { x: 180, y: 220 };
      break;
    }
    case 'eis':
      grund = '#eef3f6';
      streu(10, 10, 350, 10, 120, (x, y, g) => ({ t: 'berg', x, y, g, schnee: true }));
      f.push({ t: 'flaeche', d: blob(z, 90, 180, 60, 30), farbe: '#bcd9e6', rand: '#8fb3c4' });
      f.push({ t: 'weg', d: weg(z, [200, 235], [260, 60]) });
      gruppe = { x: 200, y: 220 };
      break;
    case 'wald':
      grund = '#cfd8a8';
      streu(40, 10, 350, 10, 230, (x, y, g) => ({ t: 'baum', x, y, g }));
      f.push({ t: 'flaeche', d: blob(z, 180, 120, 50, 35), farbe: '#dfe6b8' });
      f.push({ t: 'weg', d: weg(z, [180, 240], [180, 120]) });
      gruppe = { x: 180, y: 130 };
      break;
    case 'dorf':
      grund = '#d8d0a8';
      streu(16, 10, 350, 10, 230, (x, y, g) => ({ t: 'baum', x, y, g }));
      streu(8, 130, 240, 80, 170, (x, y) => ({ t: 'haus', x, y }));
      f.push({ t: 'weg', d: weg(z, [20, 200], [340, 60]) });
      gruppe = { x: 180, y: 190 };
      break;
    case 'hoehle':
      grund = '#3a3630';
      f.push({ t: 'flaeche', d: blob(z, 180, 120, 150, 95, 12), farbe: '#6d655a', rand: '#2a2622' });
      f.push({ t: 'flaeche', d: blob(z, 180, 120, 60, 40), farbe: '#9cc7d8', rand: '#6a9ab0' });
      streu(8, 50, 310, 40, 200, (x, y, g) => ({ t: 'fels', x, y, g }));
      f.push({ t: 'licht', x: 180, y: 120 });
      gruppe = { x: 180, y: 200 };
      break;
  }
  // Malreihenfolge: Flächen und Wege zuerst, dann Dinge von hinten (oben) nach vorne (unten)
  const rang = (x: Form) => (x.t === 'flaeche' ? 0 : x.t === 'welle' ? 1 : x.t === 'mauer' || x.t === 'weg' ? 2 : x.t === 'schiff' || x.t === 'licht' ? 4 : 3);
  const y = (x: Form) => ('y' in x ? x.y : 0);
  const formen = f.map((x, i) => ({ x, i })).sort((a, b) => rang(a.x) - rang(b.x) || (rang(a.x) === 3 ? y(a.x) - y(b.x) : 0) || a.i - b.i).map((e) => e.x);
  return { breite: B, hoehe: H, grund, formen, gruppe };
}

/** Fester Seed aus einem Text (Szenen-ID), damit jeder dieselbe Karte sieht. */
export function seedAus(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
