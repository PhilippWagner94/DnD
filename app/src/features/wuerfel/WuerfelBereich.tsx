import { useEffect, useRef, useState } from 'react';
import { Button, Card, Check, ChipAuswahl, Empty, Section, TextField } from '../../components/ui';
import { STATS } from '../../data/balance';
import type { ProbeAnfrage, StatId, Wurf, WuerfelArt } from '../../lib/typen';
import { cryptoZufall, SCHWIERIGKEITEN, seiten, sichtbareWuerfe, statName, WUERFEL } from '../../lib/wuerfel';
import { gesamtWerte, istFertig } from '../../lib/werte';
import { charakterSpeichern, holeStand, useStand } from '../../store/store';
import { hilfeNutzen, offeneHilfen } from '../../lib/team';
import { useSync, wurfSenden } from '../../store/sync';
import { missionFuerWuerfe, useWuerfe, wurfAusfuehren } from '../../store/wuerfe';
import { WurfZeile } from './WurfZeile';

type Modus = 'normal' | 'vorteil' | 'nachteil';

/** Würfel auf dem eigenen Handy; das Ergebnis erscheint bei allen (KONZEPT Abschnitte 9 und 20). */
/** Würfel mit Proben-Optionen; `logMax` begrenzt die Liste der Würfe (ganzer Verlauf im Tab „Verlauf“). */
export function WuerfelBereich({ anfragen = [], logMax, nurLog }: { anfragen?: ProbeAnfrage[]; logMax?: number; nurLog?: boolean }) {
  const { geraet, daten } = useStand();
  const sync = useSync();
  const { log, verdeckt } = useWuerfe();
  const [stat, setStat] = useState<StatId | ''>('');
  const [schwierigkeit, setSchwierigkeit] = useState(12);
  const [anlass, setAnlass] = useState('');
  const [modus, setModus] = useState<Modus>('normal');
  const [geheim, setGeheim] = useState(false);
  const [fest, setFest] = useState('');
  const [rollt, setRollt] = useState<{ art: WuerfelArt; anzeige: number } | null>(null);
  const [ergebnis, setErgebnis] = useState<Wurf | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>();

  const missionId = sync.tisch?.missionId ?? geraet.missionId;
  useEffect(() => {
    missionFuerWuerfe(missionId);
  }, [missionId]);
  useEffect(() => () => clearInterval(timer.current), []);

  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const figurId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const figur = daten.charaktere.find((c) => c.id === figurId && istFertig(c));
  const werte = figur ? gesamtWerte(figur) : undefined;
  const steuertFremd = geraet.rolle === 'spielleitung' && !istSL;
  // Hilfe eines Mitspielers: Vorteil auf die nächste Probe (hebt sich mit Nachteil auf)
  const hilfe = figur ? offeneHilfen(figur, daten.charaktere)[0] : undefined;

  function wuerfeln(art: WuerfelArt, a?: ProbeAnfrage) {
    if (rollt) return;
    const probe = a && werte ? { stat: a.stat, statWert: werte[a.stat], schwierigkeit: a.schwierigkeit } : art === 'W20' && stat && werte ? { stat, statWert: werte[stat], schwierigkeit } : undefined;
    const mitHilfe = probe && hilfe ? hilfe : undefined;
    const m = mitHilfe ? (modus === 'nachteil' ? 'normal' : 'vorteil') : modus;
    const text = a?.anlass ?? anlass;
    const w = wurfAusfuehren({
      wuerfel: art,
      wer: istSL ? 'spielleitung' : figur?.id ?? geraet.id,
      name: istSL ? geraet.name || 'Spielleitung' : figur?.name ?? (geraet.name || 'Spieler'),
      geraet: geraet.id,
      modus: m === 'normal' ? undefined : m,
      probe,
      anlass: mitHilfe ? `${text ? `${text} ` : ''}(Hilfe von ${mitHilfe.vonName})` : text,
      anfrageId: a?.id,
      verdeckt: istSL && geheim,
      istTest: geraet.testmodus || figur?.istTest || undefined,
      gesteuertVon: steuertFremd ? 'spielleitung' : undefined,
      festgelegt: geraet.testmodus && fest.trim() ? Number(fest) : undefined,
    });
    if (mitHilfe && figur) {
      const aktuell = holeStand().daten.charaktere.find((c) => c.id === figur.id) ?? figur;
      charakterSpeichern(hilfeNutzen(aktuell, mitHilfe.id));
    }
    if (!w.verdeckt) void wurfSenden();
    // Ergebnis steht fest; kurze Animation für die Spannung
    setErgebnis(null);
    const start = Date.now();
    setRollt({ art, anzeige: 1 + Math.floor(cryptoZufall() * seiten(art)) });
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      if (Date.now() - start > 900) {
        clearInterval(timer.current);
        setRollt(null);
        setErgebnis(w);
        setAnlass('');
        return;
      }
      setRollt({ art, anzeige: 1 + Math.floor(cryptoZufall() * seiten(art)) });
    }, 70);
  }

  const anzeigeLog = sichtbareWuerfe(istSL ? [...log, ...verdeckt] : log, { istSpielleitung: geraet.rolle === 'spielleitung' });

  const logListe = (
    <>
      <Section title={`Würfe ${missionId ? '' : '(ohne Mission)'}`} />
      {anzeigeLog.length ? (
        <div className="list" data-test="log">
          {(logMax ? anzeigeLog.slice(0, logMax) : anzeigeLog).map((w) => (
            <WurfZeile key={w.id} w={w} />
          ))}
        </div>
      ) : (
        <Empty>Noch keine Würfe.</Empty>
      )}
    </>
  );
  if (nurLog) return logListe;

  return (
    <>
      {anfragen.map((a) => (
        <Card key={a.id} kind="warn">
          <div className="anfrage" data-test="anfrage">
            <div>
              <div className="eyebrow">Probe von der Spielleitung</div>
              <b>{a.anlass}</b>
              {hilfe ? <p data-test="hilfe-hinweis">🤝 {hilfe.vonName} hilft dir: Vorteil</p> : null}
              <p className="muted">
                {statName(a.stat)} {werte ? werte[a.stat] : ''} · W20 + {werte ? Math.floor(werte[a.stat] / 2) : 'Wert/2'} gegen {a.schwierigkeit}
              </p>
            </div>
            <Button disabled={!!rollt || !werte} onClick={() => wuerfeln('W20', a)}>
              <span data-test="anfrage-wuerfeln">🎲 Würfeln</span>
            </Button>
          </div>
        </Card>
      ))}
      <Card>
        <div className="wuerfelbuehne" data-test="buehne">
          {rollt ? (
            <div className="wuerfel-anzeige rollt">{rollt.anzeige}</div>
          ) : ergebnis ? (
            <div className="wuerfel-ergebnis" data-test="ergebnis">
              <div className="wuerfel-anzeige">{ergebnis.ergebnis}</div>
              <WurfZeile w={ergebnis} />
            </div>
          ) : (
            <p className="muted">Tippe auf einen Würfel. Alle sehen das Ergebnis.</p>
          )}
        </div>
        <div className="wuerfelknoepfe">
          {WUERFEL.map((w) => (
            <button key={w.art} data-test={`wuerfel-${w.art}`} className={w.art === 'W20' || w.art === 'W6' ? 'gross' : ''} disabled={!!rollt} onClick={() => wuerfeln(w.art)}>
              {w.art}
            </button>
          ))}
        </div>
      </Card>

      <details className="optionen" data-test="optionen">
        <summary>Probe und Optionen{stat ? ` · ${statName(stat)}` : ''}{modus !== 'normal' ? ` · ${modus === 'vorteil' ? 'Vorteil' : 'Nachteil'}` : ''}{hilfe ? ` · 🤝 Hilfe von ${hilfe.vonName}` : ''}</summary>
      <Card>
        {werte ? (
          <>
            <span className="feldname">Probe mit W20 + Wert/2</span>
            <ChipAuswahl<StatId | ''>
              optionen={[{ value: '', label: 'ohne' }, ...STATS.map((s) => ({ value: s.id, label: `${s.name} ${werte[s.id]}` }))]}
              wert={stat}
              onChange={setStat}
            />
            {stat ? (
              <>
                <span className="feldname">Schwierigkeit</span>
                <ChipAuswahl<number> optionen={SCHWIERIGKEITEN.map((s) => ({ value: s.wert, label: `${s.name} ${s.wert}` }))} wert={schwierigkeit} onChange={setSchwierigkeit} />
              </>
            ) : null}
          </>
        ) : !istSL ? (
          <p className="muted">Für Proben mit deinen Werten zuerst einen Charakter wählen.</p>
        ) : null}
        <span className="feldname">Vorteil / Nachteil</span>
        <ChipAuswahl<Modus>
          optionen={[
            { value: 'normal', label: 'normal' },
            { value: 'vorteil', label: 'Vorteil (besserer von 2)' },
            { value: 'nachteil', label: 'Nachteil (schlechterer von 2)' },
          ]}
          wert={modus}
          onChange={setModus}
        />
        <TextField label="Wofür? (optional)" value={anlass} onChange={setAnlass} placeholder="z. B. Treibholz finden" />
        {istSL ? <Check label="🔒 Verdeckt würfeln (nur du siehst es)" checked={geheim} onChange={setGeheim} /> : null}
        {geraet.testmodus ? (
          <label className="field">
            <span>Testmodus: Ergebnis festlegen (leer = Zufall)</span>
            <input data-test="festlegen" inputMode="numeric" value={fest} onChange={(e) => setFest(e.target.value.replace(/\D/g, ''))} />
          </label>
        ) : null}
      </Card>
      </details>

      {logListe}
    </>
  );
}
