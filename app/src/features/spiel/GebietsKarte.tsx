import { useEffect, useState } from 'react';
import { gebietErzeugen, GEBIET_NAME, gebietRaten, seedAus, type Form, type GebietArt } from '../../lib/gebiet';

/** Lädt ein optionales Bild (z. B. von Meshy) und meldet, ob es da ist. */
export function useBildDa(url: string | undefined): boolean {
  const [da, setDa] = useState(false);
  useEffect(() => {
    setDa(false);
    if (!url) return;
    let aktiv = true;
    const img = new Image();
    img.onload = () => aktiv && setDa(true);
    img.onerror = () => aktiv && setDa(false);
    img.src = url;
    return () => {
      aktiv = false;
    };
  }, [url]);
  return da;
}

export function kartenBild(name: string): string {
  return `${import.meta.env.BASE_URL}karten/${name}.webp`;
}

function FormSvg({ f }: { f: Form }) {
  switch (f.t) {
    case 'flaeche':
      return <path d={f.d} fill={f.farbe} stroke={f.rand ?? 'none'} strokeWidth={2} />;
    case 'berg': {
      const w = 18 * f.g;
      const h = 22 * f.g;
      return (
        <g>
          <path d={`M${f.x - w} ${f.y} L${f.x} ${f.y - h} L${f.x + w} ${f.y} Z`} fill="#9a8d74" stroke="#5e5444" strokeWidth={1.5} />
          <path d={`M${f.x} ${f.y - h} L${f.x + w} ${f.y} L${f.x + w * 0.2} ${f.y} Z`} fill="#7d715c" />
          {f.schnee ? <path d={`M${f.x - w * 0.35} ${f.y - h * 0.65} L${f.x} ${f.y - h} L${f.x + w * 0.35} ${f.y - h * 0.65} L${f.x + w * 0.1} ${f.y - h * 0.55} Z`} fill="#fff" /> : null}
        </g>
      );
    }
    case 'baum':
      return (
        <g>
          <rect x={f.x - 1.5} y={f.y} width={3} height={6 * f.g} fill="#6b4a2a" />
          <circle cx={f.x} cy={f.y - 2} r={8 * f.g} fill="#5d8a3c" stroke="#3d6226" strokeWidth={1} />
        </g>
      );
    case 'welle':
      return <path d={`M${f.x - 9} ${f.y} q4.5 -5 9 0 t9 0`} fill="none" stroke="#e8f2f5" strokeWidth={1.5} strokeLinecap="round" opacity={0.8} />;
    case 'fels':
      return <ellipse cx={f.x} cy={f.y} rx={7 * f.g} ry={5 * f.g} fill="#6f6a62" stroke="#45413b" strokeWidth={1} />;
    case 'haus':
      return (
        <g>
          <rect x={f.x - 7} y={f.y - 5} width={14} height={10} fill="#c9a26a" stroke="#6b4a2a" />
          <path d={`M${f.x - 9} ${f.y - 5} L${f.x} ${f.y - 13} L${f.x + 9} ${f.y - 5} Z`} fill="#9b3d2a" />
        </g>
      );
    case 'mauer':
      return <path d={f.d} fill="none" stroke="#6d7680" strokeWidth={4} strokeLinecap="square" opacity={0.85} />;
    case 'weg':
      return <path d={f.d} fill="none" stroke="#8a5a2b" strokeWidth={2.5} strokeDasharray="6 6" strokeLinecap="round" />;
    case 'schiff':
      return (
        <g>
          <path d={`M${f.x - 22} ${f.y} Q${f.x} ${f.y + 14} ${f.x + 22} ${f.y} Z`} fill="#7a5534" stroke="#3f2a18" strokeWidth={1.5} />
          <rect x={f.x - 1.5} y={f.y - 30} width={3} height={30} fill="#3f2a18" />
          <path d={`M${f.x + 2} ${f.y - 28} L${f.x + 18} ${f.y - 8} L${f.x + 2} ${f.y - 8} Z`} fill="#f2ead6" stroke="#8a7a50" />
        </g>
      );
    case 'licht':
      return (
        <g>
          <circle cx={f.x} cy={f.y} r={18} fill="#7fd6ff" opacity={0.25} />
          <circle cx={f.x} cy={f.y} r={7} fill="#bfeeff" />
        </g>
      );
  }
}

/** Szenenbild oder grobe Karte des Gebiets (kein Raster). Bilder unter public/karten/: gebiet-<mission>-<szene>.webp oder gebiet-<art>.webp ersetzen die Zeichnung. */
export function GebietsKarte({ missionId, szeneId, titel, text, art, eigenesBild }: { missionId: string; szeneId: string; titel: string; text: string; art?: GebietArt; eigenesBild?: string }) {
  const g = art ?? gebietRaten(`${titel} ${text}`);
  // Bild für genau diese Szene, sonst eins für die Gebietsart, sonst Zeichnung
  const szenenBild = kartenBild(eigenesBild ?? `gebiet-${missionId}-${szeneId}`);
  const artBild = kartenBild(`gebiet-${g}`);
  const szenenDa = useBildDa(szenenBild);
  const artDa = useBildDa(artBild);
  const bildDa = szenenDa || artDa;
  const bild = szenenDa ? szenenBild : artBild;
  const k = gebietErzeugen(g, seedAus(`${missionId}/${szeneId}`));
  return (
    <div className="gebietskarte" data-test="gebietskarte">
      {bildDa ? (
        <img src={bild} alt={titel} />
      ) : (
        <svg viewBox={`0 0 ${k.breite} ${k.hoehe}`} role="img" aria-label={`Karte: ${GEBIET_NAME[g]}`}>
          <defs>
            <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
              <stop offset="60%" stopColor="#000" stopOpacity="0" />
              <stop offset="100%" stopColor="#3a2a14" stopOpacity="0.45" />
            </radialGradient>
          </defs>
          <rect width={k.breite} height={k.hoehe} fill={k.grund} />
          {k.formen.map((f, i) => (
            <FormSvg key={i} f={f} />
          ))}
          <g>
            <circle cx={k.gruppe.x} cy={k.gruppe.y} r={9} fill="#d9a441" stroke="#1c1408" strokeWidth={2} />
            <text x={k.gruppe.x} y={k.gruppe.y + 4} textAnchor="middle" fontSize={10}>
              ★
            </text>
          </g>
          <g transform="translate(332 212)" opacity={0.75}>
            <path d="M0 -14 L4 0 L0 14 L-4 0 Z" fill="#3a2a14" />
            <text y={-17} textAnchor="middle" fontSize={8} fill="#3a2a14">
              N
            </text>
          </g>
          <rect width={k.breite} height={k.hoehe} fill="url(#vignette)" />
        </svg>
      )}
      <div className="gebiet-name">{eigenesBild ? titel : GEBIET_NAME[g]}</div>
    </div>
  );
}
