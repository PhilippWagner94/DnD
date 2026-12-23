import { ausschnittStil, bildUrl } from '../data/bilder';

/** Platzhalter für Gegner, deren Bild noch fehlt. */
export function PlatzhalterBild({ symbol, farbe }: { symbol: string; farbe: string }) {
  return (
    <span className="platzhalter" style={{ background: farbe }}>
      {symbol}
    </span>
  );
}

/** Rundes Porträt aus einem Ganzkörperbild (oben zugeschnitten, siehe MESHY-PROMPTS.md). */
export function Figur({ datei, groesse = 48, titel, ohneBild }: { datei: string; groesse?: number; titel?: string; ohneBild?: { symbol: string; farbe: string } }) {
  return (
    <span className="figur" style={{ width: groesse, height: groesse }} title={titel}>
      {ohneBild ? <PlatzhalterBild {...ohneBild} /> : <img src={bildUrl(datei)} alt={titel ?? ''} style={ausschnittStil(datei)} />}
    </span>
  );
}
