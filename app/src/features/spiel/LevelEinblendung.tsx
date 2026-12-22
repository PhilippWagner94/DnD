import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BALANCE } from '../../data/balance';
import { stufe } from '../../lib/werte';
import { useStand } from '../../store/store';

// Merkt sich je Gerät das zuletzt gesehene Level je Charakter. Beim ersten Mal wird nur gemerkt, nichts gezeigt.
const KEY = 'dnd:level-gesehen:v1';

function lade(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

/** „Level aufgestiegen!“ für die eigene Figur (KONZEPT Abschnitt 10). */
export function LevelEinblendung() {
  const { geraet, daten } = useStand();
  const navigate = useNavigate();
  const [gesehen, setGesehen] = useState(lade);
  const id = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const c = daten.charaktere.find((x) => x.id === id && x.klasse);
  if (!c) return null;
  const lv = stufe(c);
  const vorher = gesehen[c.id];
  const merken = () => {
    const neu = { ...gesehen, [c.id]: lv };
    try {
      localStorage.setItem(KEY, JSON.stringify(neu));
    } catch {
      /* egal */
    }
    setGesehen(neu);
  };
  if (vorher === undefined || lv < vorher) {
    // erstes Mal oder Abstieg/Neustart: still merken
    queueMicrotask(merken);
    return null;
  }
  if (lv <= vorher) return null;
  const stufen = lv - vorher;
  return (
    <div className="einblendung level" data-test="level-einblendung" onClick={merken}>
      <div className="karte">
        <div className="wer">{c.name}</div>
        <div className="gross">⬆️ {lv}</div>
        <div className="text">
          Level {lv}! +{stufen * BALANCE.punkteProLevel} Punkte zum Verteilen und {stufen === 1 ? 'ein neuer Skill' : `${stufen} neue Skills`}.
        </div>
        <button
          className="btn"
          onClick={(e) => {
            e.stopPropagation();
            merken();
            navigate('/charakter');
          }}
        >
          Zum Charakter
        </button>
      </div>
    </div>
  );
}
