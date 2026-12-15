import { bildUrl } from '../data/bilder';

/** Rundes Porträt aus einem Ganzkörperbild (oben zugeschnitten, siehe MESHY-PROMPTS.md). */
export function Figur({ datei, groesse = 48, titel }: { datei: string; groesse?: number; titel?: string }) {
  return (
    <span className="figur" style={{ width: groesse, height: groesse }} title={titel}>
      <img src={bildUrl(datei)} alt={titel ?? ''} loading="lazy" />
    </span>
  );
}
