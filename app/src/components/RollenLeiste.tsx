import { gleicheRolle, rollenOptionen, wechsleAktiveRolle } from '../lib/rolle';
import { setzeGeraet, useStand } from '../store/store';

/** Umschalter „Du spielst als …“ unter der Kopfzeile; nur im Testmodus der Spielleitung sichtbar. */
export function RollenLeiste() {
  const { geraet, daten } = useStand();
  const optionen = rollenOptionen(geraet, daten.charaktere);
  if (!optionen.length) return null;
  return (
    <div className="rollenleiste" data-test="rollenleiste">
      <span className="label">Du spielst als</span>
      <div className="rollen">
        {optionen.map((o) => (
          <button
            key={o.rolle.art === 'spieler' ? o.rolle.id : 'sl'}
            className={gleicheRolle(o.rolle, geraet.aktiveRolle) ? 'on' : ''}
            onClick={() => setzeGeraet((g) => wechsleAktiveRolle(g, o.rolle, daten.charaktere))}
          >
            {o.rolle.art === 'spielleitung' ? '👑 ' : o.istTest ? '🧪 ' : ''}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
