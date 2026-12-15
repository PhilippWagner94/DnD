import { Link } from 'react-router-dom';
import { Card, Chip, List, Page, Row, Section } from '../../components/ui';
import { MISSIONEN, missionNachId } from '../../data/missionen';
import { spielleitungStatus } from '../../lib/tisch';
import { useStand } from '../../store/store';
import { useSync } from '../../store/sync';

/** Missionsauswahl nach der Rollenwahl. Spielleitung wählt, Spieler sehen die Wahl oder warten. */
export default function MissionenPage() {
  const { geraet, token } = useStand();
  const sync = useSync();
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  // ohne Sync gilt für die Spielleitung die lokal gewählte Mission
  const gewaehltId = sync.tisch?.missionId ?? (istSL && !token ? geraet.missionId : undefined);
  const gewaehlt = missionNachId(gewaehltId);
  const sl = spielleitungStatus(sync.tisch, geraet.id);

  return (
    <Page title="Missionen">
      {!token ? (
        <Card kind="warn">
          Ohne Token gibt es keinen Abgleich mit den anderen Handys. <Link to="/mehr">Token eintragen</Link>
        </Card>
      ) : null}

      {istSL ? (
        <>
          {sl.art === 'andere' ? (
            <Card kind="warn">
              Laut Sync ist <b>{sl.name}</b> Spielleitung. Du kannst unter „Leitung“ übernehmen.
            </Card>
          ) : null}
          <Section title="Mission für alle wählen" />
        </>
      ) : (
        <div data-test="spieler-mission">
          {gewaehlt ? (
            <Card>
              <div className="eyebrow">Die Spielleitung hat gewählt</div>
              <h2 className="missionstitel">
                Mission {gewaehlt.nummer}: {gewaehlt.titel}
              </h2>
              <p className="muted">{gewaehlt.untertitel}</p>
              <Link className="btn block" to={`/mission/${gewaehlt.id}`}>
                Zur Mission
              </Link>
            </Card>
          ) : (
            <Card>
              <div className="warten" data-test="warte">
                <span className="puls" /> Warte auf Spielleitung …
              </div>
              <p className="muted">Sobald die Spielleitung eine Mission wählt, erscheint sie hier.</p>
            </Card>
          )}
          <Section title="Alle Missionen" />
        </div>
      )}

      <List>
        {MISSIONEN.map((m) => (
          <Row
            key={m.id}
            to={`/mission/${m.id}`}
            title={
              <>
                Mission {m.nummer}: {m.titel} {m.id === gewaehltId ? <Chip>gewählt</Chip> : null}
              </>
            }
            sub={`${m.untertitel} · ${m.szenen.length} Szenen · ${m.spieler.min}–${m.spieler.max} Spieler`}
          />
        ))}
      </List>

      <Section title="Charakter" />
      <Card kind="soft">
        <b>Alten Charakter weiterspielen oder neuen anlegen</b>
        <p className="muted">Kommt in Phase 2.</p>
      </Card>
    </Page>
  );
}
