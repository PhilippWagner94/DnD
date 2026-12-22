import { STATS } from '../data/balance';
import type { Charakter, StatId } from '../lib/typen';
import { ausruestungBoni } from '../lib/ausruestung';
import { effektSumme, gesamtWerte, grundWerte, kannErhoehen, kannSenken, punktAendern, skillBoni } from '../lib/werte';

/** Stat-Liste; mit `onChange` zum Verteilen der Skillpunkte (große ± Knöpfe statt Ziehen). */
export function WerteTabelle({ c, onChange }: { c: Charakter; onChange?: (c: Charakter) => void }) {
  const grund = grundWerte(c);
  const effekt = effektSumme(c);
  const gesamt = gesamtWerte(c);
  const skills = skillBoni(c);
  const items = ausruestungBoni(c);
  return (
    <div className="werte" data-test="werte">
      {STATS.map((s) => {
        const e = effekt[s.id] + (skills[s.id] ?? 0) + (items[s.id] ?? 0);
        return (
          <div key={s.id} className="wert">
            <div className="name">
              <b>{s.name}</b>
              <small>{s.wofuer}</small>
            </div>
            {onChange ? (
              <button aria-label={`${s.name} senken`} disabled={!kannSenken(c, s.id)} onClick={() => onChange(punktAendern(c, s.id as StatId, -1))}>
                −
              </button>
            ) : null}
            <span className="zahl" data-test={`wert-${s.id}`}>
              {e ? gesamt[s.id] : grund[s.id]}
              {e ? <small className={e > 0 ? 'plus' : 'minus'}>{e > 0 ? `+${e}` : e}</small> : null}
            </span>
            {onChange ? (
              <button aria-label={`${s.name} erhöhen`} data-test={`plus-${s.id}`} disabled={!kannErhoehen(c, s.id)} onClick={() => onChange(punktAendern(c, s.id as StatId, 1))}>
                +
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
