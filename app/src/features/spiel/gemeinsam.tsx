import { useEffect } from 'react';
import { missionNachId } from '../../data/missionen';
import type { Mission } from '../../data/missionen/typen';
import { sichtbareCharaktere } from '../../lib/rolle';
import type { Charakter } from '../../lib/typen';
import { istFertig } from '../../lib/werte';
import { missionFuerKampf } from '../../store/kampf';
import { missionFuerSpiel } from '../../store/spiel';
import { useStand } from '../../store/store';
import { useSync } from '../../store/sync';
import { missionFuerWuerfe } from '../../store/wuerfe';

/** Aktuell gewählte Mission (laut Tisch, ohne Sync die lokal gewählte). Stellt Spielstand und Würfel-Log darauf ein. */
export function useAktuelleMission(): Mission | undefined {
  const { geraet } = useStand();
  const sync = useSync();
  const id = sync.tisch?.missionId ?? geraet.missionId;
  useEffect(() => {
    missionFuerSpiel(id);
    missionFuerWuerfe(id);
    missionFuerKampf(id);
  }, [id]);
  return missionNachId(id);
}

/** Fertige Charaktere am Tisch (im Testmodus mit Testspielern). */
export function useMitspieler(): Charakter[] {
  const { geraet, daten } = useStand();
  return sichtbareCharaktere(daten.charaktere, geraet.testmodus)
    .filter(istFertig)
    .sort((a, b) => Number(a.istTest) - Number(b.istTest) || a.name.localeCompare(b.name, 'de'));
}

/** Empfänger wählen: leer = alle. */
export function Empfaenger({ liste, wert, onChange, alleErlaubt = true }: { liste: Charakter[]; wert: string[]; onChange: (v: string[]) => void; alleErlaubt?: boolean }) {
  const umschalten = (id: string) => onChange(wert.includes(id) ? wert.filter((x) => x !== id) : [...wert, id]);
  return (
    <div className="chips" data-test="empfaenger">
      {alleErlaubt ? (
        <button className={`chip-btn ${wert.length === 0 ? 'on' : ''}`} onClick={() => onChange([])}>
          Alle
        </button>
      ) : null}
      {liste.map((c) => (
        <button key={c.id} className={`chip-btn ${wert.includes(c.id) ? 'on' : ''}`} onClick={() => umschalten(c.id)}>
          {c.istTest ? '🧪 ' : ''}
          {c.name}
        </button>
      ))}
    </div>
  );
}

export function uhrzeit(iso: string): string {
  return new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}
