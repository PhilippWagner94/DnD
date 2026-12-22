import { useState } from 'react';
import { Button, Card, Section } from '../../components/ui';
import { folgenIdeen } from '../../data/folgen';
import { folgeErledigen, folgeWirkung, type OffeneFolge } from '../../lib/folgen';
import type { Folge } from '../../lib/typen';
import { statName, wurfText } from '../../lib/wuerfel';
import { folgeAnwenden } from '../../store/folgen';
import { spielAendern } from '../../store/spiel';
import { holeStand } from '../../store/store';

/** Liste von Konsequenzen; ein Tipp wählt aus. */
export function FolgenListe({ folgen, onWahl }: { folgen: Folge[]; onWahl: (f: Folge) => void }) {
  return (
    <div className="list folgen">
      {folgen.map((f) => {
        const wirkung = folgeWirkung(f);
        return (
          <button key={f.text} className="row" data-test="folge" onClick={() => onWahl(f)}>
            <div className="main">
              <div className="title">{f.text}</div>
              <div className="sub">{wirkung || 'nur Erzählung'}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Pult: misslungene Proben mit angekündigter Konsequenz und weiteren Ideen. */
export function OffeneFolgenBereich({ offen, zeige }: { offen: OffeneFolge[]; zeige: (t: string) => void }) {
  if (!offen.length) return null;
  return (
    <>
      <Section title={`Konsequenzen (${offen.length})`} />
      {offen.map((o) => (
        <FolgenKarte key={o.schluessel} o={o} zeige={zeige} />
      ))}
    </>
  );
}

function FolgenKarte({ o, zeige }: { o: OffeneFolge; zeige: (t: string) => void }) {
  const [ideen, setIdeen] = useState(!o.anfrage.folgen?.length);
  const { anfrage: a, wurf: w } = o;
  const erledigen = () => spielAendern((s) => (s ? folgeErledigen(s, o.schluessel, holeStand().geraet.id) : s));
  function anwenden(f: Folge) {
    folgeAnwenden(f, [w.wer], a.anlass);
    erledigen();
    zeige(`${w.name}: ${folgeWirkung(f) || f.text}`);
  }
  return (
    <Card kind="warn">
      <div data-test="konsequenz">
        <b>
          💥 {w.name}: {a.anlass}
        </b>
        <p className="muted klein">
          {statName(a.stat)} misslungen · {wurfText(w)}
        </p>
        {a.folgen?.length ? (
          <>
            <span className="feldname">Angekündigt</span>
            <FolgenListe folgen={a.folgen} onWahl={anwenden} />
          </>
        ) : null}
        {ideen ? (
          <>
            <span className="feldname">Ideen</span>
            <FolgenListe folgen={folgenIdeen(a.stat)} onWahl={anwenden} />
          </>
        ) : null}
        <div className="knopfreihe">
          {!ideen ? (
            <Button small kind="secondary" onClick={() => setIdeen(true)}>
              <span data-test="folgen-ideen">💡 Andere Ideen</span>
            </Button>
          ) : null}
          <Button small kind="secondary" onClick={erledigen}>
            <span data-test="folge-keine">Keine Konsequenz</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
