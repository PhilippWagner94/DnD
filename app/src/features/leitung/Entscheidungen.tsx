import { useState } from 'react';
import { Button, Card, Check } from '../../components/ui';
import { missionName } from '../../data/missionen';
import type { Mission, Szene } from '../../data/missionen/typen';
import { gewaehlteOption } from '../../lib/mission';
import { gruppeFuer, missionStarten, optionAnwenden, optionWirkung } from '../../store/entscheidung';
import { useStand } from '../../store/store';
import { useMitspieler } from '../spiel/gemeinsam';

/** Entscheidungen der Gruppe in dieser Szene; ein Tipp erzählt das Ergebnis und wendet die Folgen an. */
export function EntscheidungenBereich({ szene, merker = [], zeige }: { szene: Szene; merker?: string[]; zeige: (t: string) => void }) {
  const { geraet } = useStand();
  const gruppe = gruppeFuer(useMitspieler(), geraet.testmodus);
  return (
    <>
      {(szene.entscheidungen ?? []).map((e) => {
        const gewaehlt = gewaehlteOption(e.optionen, merker);
        return (
          <Card key={e.id} kind={gewaehlt ? 'soft' : undefined}>
            <div data-test={`entscheidung-${e.id}`}>
              <div className="eyebrow">⚖️ Entscheidung der Gruppe</div>
              <b>{e.frage}</b>
              {gewaehlt ? (
                <p data-test="entschieden">
                  ✔ {gewaehlt.text}
                  <br />
                  <small className="muted">{gewaehlt.vorschau}</small>
                </p>
              ) : (
                <div className="list folgen">
                  {e.optionen.map((o) => {
                    const wirkung = optionWirkung(o);
                    return (
                      <button
                        key={o.merker}
                        className="row"
                        data-test={`option-${o.merker}`}
                        onClick={() => {
                          optionAnwenden(szene, o, gruppe);
                          zeige(`Entschieden: ${o.text}`);
                        }}
                      >
                        <div className="main">
                          <div className="title">{o.text}</div>
                          <div className="sub">
                            {wirkung ? `Für jeden: ${wirkung}. ` : ''}🔒 {o.vorschau}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </>
  );
}

/** Startkarte im Pult und „Mission neu beginnen“. */
export function MissionStart({ m, neu }: { m: Mission; neu?: boolean }) {
  const { geraet } = useStand();
  const gruppe = gruppeFuer(useMitspieler(), geraet.testmodus);
  const [aufAnfang, setAufAnfang] = useState(!!m.neustart);
  return (
    <Card>
      <div className="eyebrow">{missionName(m)}</div>
      <h2 className="missionstitel">{m.titel}</h2>
      <p className="muted">
        {neu
          ? 'Beginnt wieder bei der ersten Szene. Erzählung, Entscheidungen, laufende Kämpfe und Minispiele dieses Durchgangs sind dann weg.'
          : 'Beim Start sehen alle die erste Szene und können Aktionen vorschlagen.'}
      </p>
      {m.neustart || neu ? (
        <div data-test="auf-anfang">
          <Check label="Alle Charaktere beginnen bei Level 1" checked={aufAnfang} onChange={setAufAnfang} />
          <p className="muted klein">
            {aufAnfang
              ? `EP, Skills, gefundene Gegenstände und Boni von ${gruppe.length ? gruppe.map((c) => c.name).join(', ') : 'allen'} verfallen. Name, Volk, Klasse und Startausrüstung bleiben.`
              : 'Alle behalten Level, Skills und Gegenstände. Die Kämpfe sind für Level 1 gedacht und werden dann leichter.'}
          </p>
        </div>
      ) : null}
      <Button block kind={neu ? 'danger' : undefined} onClick={() => missionStarten(m, gruppe, aufAnfang)}>
        <span data-test={neu ? 'mission-neu-starten' : 'mission-starten'}>▶ {neu ? 'Mission wirklich neu beginnen' : 'Mission starten'}</span>
      </Button>
    </Card>
  );
}
