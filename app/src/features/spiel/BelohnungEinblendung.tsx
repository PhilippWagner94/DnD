import { useEffect, useState } from 'react';
import { belohnungText, neueBelohnungen } from '../../lib/belohnung';
import { useStand } from '../../store/store';

// Merkt sich je Gerät, welche Belohnungen schon gezeigt wurden. Beim allerersten Start gilt alles Vorhandene als gesehen.
const KEY = 'dnd:belohnung-gesehen:v1';

function ladeGesehen(): Set<string> | null {
  try {
    const t = localStorage.getItem(KEY);
    return t ? new Set(JSON.parse(t) as string[]) : null;
  } catch {
    return null;
  }
}
function speichere(s: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...s].slice(-500)));
  } catch {
    /* egal */
  }
}

/** Große Einblendung, wenn die eigene Figur etwas von der Spielleitung bekommt. */
export function BelohnungEinblendung() {
  const { geraet, daten } = useStand();
  const id = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const c = daten.charaktere.find((x) => x.id === id);
  const [gesehen, setGesehen] = useState<Set<string>>(() => {
    const g = ladeGesehen();
    if (g) return g;
    const neu = new Set(daten.charaktere.flatMap((x) => (x.belohnungen ?? []).map((b) => b.id)));
    speichere(neu);
    return neu;
  });
  const neu = id ? neueBelohnungen(c, gesehen) : [];
  const b = neu[0];

  useEffect(() => {
    if (!b) return;
    try {
      navigator.vibrate?.([60, 40, 60]);
    } catch {
      /* nicht überall erlaubt */
    }
  }, [b]);

  if (!b || !c) return null;
  const weiter = () => {
    const g = new Set(gesehen);
    g.add(b.id);
    speichere(g);
    setGesehen(g);
  };
  return (
    <div className="einblendung belohnung" data-test="belohnung-einblendung" onClick={weiter}>
      <div className="karte">
        <div className="wer">{b.art === 'neustart' ? 'Ein neues Abenteuer für' : (b.wert ?? 0) < 0 ? 'Strafe für' : b.art === 'leben' ? 'Heilung für' : 'Belohnung für'} {c.name}</div>
        <div className="gross">{b.art === 'neustart' ? '🌅' : (b.wert ?? 0) < 0 ? '⚖️' : b.art === 'leben' ? '✚' : '🎁'}</div>
        <div className="text">{belohnungText(b, c)}</div>
        {b.grund ? <div className="anlass">{b.grund}</div> : null}
        {neu.length > 1 ? <small className="mehr">+{neu.length - 1} weitere</small> : null}
        <small className="mehr">Tippen zum Schließen</small>
      </div>
    </div>
  );
}
