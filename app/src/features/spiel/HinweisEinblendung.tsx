import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { hinweiseNachrichten, hinweiseSpielleitung, hinweiseSpieler, type Hinweis } from '../../lib/hinweise';
import { useSpiel } from '../../store/spiel';
import { useStand } from '../../store/store';
import { useWuerfe } from '../../store/wuerfe';
import { useAktuelleMission } from './gemeinsam';

// Kleine Meldung unten, wenn zwischen Spielleitung und Spieler etwas Neues passiert (Wunsch, Geflüstertes, Antwort, Probe).
// Je Gerät gemerkt; beim ersten Start gilt alles Vorhandene als gesehen. Verschwindet nach 8 s oder per Tipp.
const KEY = 'dnd:hinweis-gesehen:v1';

function lade(): Set<string> | null {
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

export function HinweisEinblendung() {
  const { geraet, daten } = useStand();
  const m = useAktuelleMission();
  const { spielstand, wuensche } = useSpiel();
  const { log } = useWuerfe();
  const navigate = useNavigate();
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const wer = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const alle: Hinweis[] = istSL
    ? hinweiseSpielleitung(wuensche, s)
    : wer
      ? [...hinweiseSpieler(s, wer, wuensche, log), ...hinweiseNachrichten(wer, daten.charaktere)].sort((a, b) => a.zeit.localeCompare(b.zeit))
      : [];
  const [gesehen, setGesehen] = useState<Set<string> | null>(() => lade());

  // Erster Start: Vorhandenes nicht nachträglich einblenden
  useEffect(() => {
    if (gesehen || (!s && !alle.length)) return;
    const g = new Set(alle.map((h) => h.id));
    speichere(g);
    setGesehen(g);
  }, [gesehen, s, alle]);

  const neu = gesehen ? alle.filter((h) => !gesehen.has(h.id)) : [];
  const h = neu[0];

  function weg(x: Hinweis) {
    const g = new Set(gesehen ?? []);
    g.add(x.id);
    speichere(g);
    setGesehen(g);
  }

  useEffect(() => {
    if (!h) return;
    try {
      navigator.vibrate?.(40);
    } catch {
      /* nicht überall erlaubt */
    }
    const t = setTimeout(() => weg(h), 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h?.id]);

  if (!h) return null;
  return (
    <div className="hinweis" data-test="hinweis" role="status">
      <div className="hinweis-text" onClick={() => weg(h)}>
        <b>{h.titel}</b>
        <span>{h.text}</span>
        {neu.length > 1 ? <small className="muted">+{neu.length - 1} weitere</small> : null}
      </div>
      <button
        className="chip-btn"
        data-test="hinweis-ansehen"
        onClick={() => {
          weg(h);
          navigate(h.ziel);
        }}
      >
        Ansehen
      </button>
    </div>
  );
}
