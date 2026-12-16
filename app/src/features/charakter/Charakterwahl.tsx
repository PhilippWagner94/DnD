import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Portraet } from '../../components/Portraet';
import { Button, Card, List, Row, Section } from '../../components/ui';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { eigeneCharaktere, fremdeCharaktere } from '../../lib/charaktere';
import type { Charakter } from '../../lib/typen';
import { charakterSpeichern, setzeGeraet, useStand } from '../../store/store';
import { stufe } from '../../lib/werte';

export function kurzInfo(c: Charakter): string {
  return [volkNachId(c.volk)?.name, klasseNachId(c.klasse)?.name, `Level ${stufe(c)}`].filter(Boolean).join(' · ');
}

/** „Alten Charakter weiterspielen“ oder „Neuen anlegen“ (KONZEPT Abschnitt 19). */
export function Charakterwahl() {
  const { geraet, daten, token } = useStand();
  const [uebernehmen, setUebernehmen] = useState<string | null>(null);
  const eigene = eigeneCharaktere(daten.charaktere, geraet);
  const fremde = fremdeCharaktere(daten.charaktere, geraet);

  function waehlen(id: string) {
    setzeGeraet((g) => ({ ...g, spielerId: id, aktiveRolle: { art: 'spieler', id } }));
  }

  return (
    <div data-test="charakterwahl">
      <Link className="btn block" to="/charakter/neu" data-test="neuer-charakter">
        ➕ Neuen Charakter anlegen
      </Link>
      {eigene.length ? (
        <>
          <Section title="Alten Charakter weiterspielen" />
          <List>
            {eigene.map((c) => (
              <Row key={c.id} onClick={() => waehlen(c.id)} title={<span className="mit-bild"><Portraet c={c} groesse={40} /> {c.name}</span>} sub={kurzInfo(c)} />
            ))}
          </List>
        </>
      ) : null}
      {fremde.length ? (
        <>
          <Section title="Handy gewechselt? Charakter übernehmen" />
          <List>
            {fremde.map((c) => (
              <Row
                key={c.id}
                onClick={() => setUebernehmen(c.id)}
                title={<span className="mit-bild"><Portraet c={c} groesse={40} /> {c.name}</span>}
                sub={kurzInfo(c)}
              />
            ))}
          </List>
          {uebernehmen ? (
            <Card kind="warn">
              <p>
                <b>{fremde.find((c) => c.id === uebernehmen)?.name}</b> auf dieses Handy holen? Nur machen, wenn es wirklich dein Charakter ist.
              </p>
              <div className="knopfreihe">
                <Button kind="secondary" onClick={() => setUebernehmen(null)}>
                  Abbrechen
                </Button>
                <Button
                  onClick={() => {
                    const c = fremde.find((x) => x.id === uebernehmen)!;
                    charakterSpeichern({ ...c, besitzer: geraet.id });
                    waehlen(c.id);
                  }}
                >
                  Übernehmen
                </Button>
              </div>
            </Card>
          ) : null}
        </>
      ) : null}
      {!token ? <p className="muted">Ohne Token bleibt der Charakter nur auf diesem Handy.</p> : null}
    </div>
  );
}
