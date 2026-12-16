import type { Wurf } from '../../lib/typen';
import { wurfText, wurfUrteil } from '../../lib/wuerfel';

export function UrteilChip({ w }: { w: Wurf }) {
  const u = wurfUrteil(w);
  return u ? <span className={`urteil ${u.art}`}>{u.text}</span> : null;
}

/** Eine Zeile im Würfel-Log. */
export function WurfZeile({ w }: { w: Wurf }) {
  return (
    <div className="wurfzeile" data-test="wurf">
      <span className={`wurfzahl ${wurfUrteil(w)?.art ?? ''}`}>{w.ergebnis}</span>
      <div className="main">
        <div className="title">
          {w.name}
          {w.istTest ? <span className="chip gray">Test</span> : null}
          {w.verdeckt ? <span className="chip gray">🔒 verdeckt</span> : null}
          {w.festgelegt ? <span className="chip warn">festgelegt</span> : null}
        </div>
        <div className="sub">
          {w.anlass ? <b>{w.anlass}: </b> : null}
          {wurfText(w)}
          {w.gesteuertVon ? ' · gesteuert von Spielleitung' : ''}
        </div>
      </div>
      <div className="right">
        <UrteilChip w={w} />
        <small>{new Date(w.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</small>
      </div>
    </div>
  );
}
