import { useEffect } from 'react';
import { wurfText } from '../../lib/wuerfel';
import { einblendungWeiter, useWuerfe } from '../../store/wuerfe';
import { UrteilChip } from './WurfZeile';

/** Große Einblendung neuer Würfe anderer Handys (KONZEPT Abschnitt 20). Tippen schließt. */
export function Einblendung() {
  const { warteschlange } = useWuerfe();
  const w = warteschlange[0];
  useEffect(() => {
    if (!w) return;
    try {
      navigator.vibrate?.(60);
    } catch {
      /* nicht überall erlaubt */
    }
    const t = setTimeout(einblendungWeiter, 4500);
    return () => clearTimeout(t);
  }, [w]);
  if (!w) return null;
  return (
    <div className="einblendung" data-test="einblendung" onClick={einblendungWeiter}>
      <div className="karte">
        <div className="wer">
          {w.name} würfelt {w.wuerfel}
          {w.istTest ? ' (Test)' : ''}
        </div>
        {w.anlass ? <div className="anlass">{w.anlass}</div> : null}
        <div className="gross">{w.ergebnis}</div>
        <div className="text">{wurfText(w)}</div>
        <UrteilChip w={w} />
        {warteschlange.length > 1 ? <small className="mehr">+{warteschlange.length - 1} weitere</small> : null}
      </div>
    </div>
  );
}
