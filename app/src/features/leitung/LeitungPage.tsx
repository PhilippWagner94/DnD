import { Button, Card, Check, Chip, List, Page, Row, Section, useToast } from '../../components/ui';
import { missionNachId } from '../../data/missionen';
import { setzeTestmodus, testdatenLoeschen, testspielerErgaenzen } from '../../lib/rolle';
import { istFertig, schnellanlage } from '../../lib/werte';
import { spielleitungStatus } from '../../lib/tisch';
import { charakterSpeichern, setzeDaten, setzeGeraet, useStand } from '../../store/store';
import { spielleitungAnmelden, useSync } from '../../store/sync';

/** Spielleiter-Bereich (Grundgerüst). Story-Pult, Gegner, Würfel-Kontrolle folgen ab Phase 3. */
export default function LeitungPage() {
  const { geraet, daten, token } = useStand();
  const sync = useSync();
  const [toast, zeige] = useToast();
  const sl = spielleitungStatus(sync.tisch, geraet.id);
  const mission = missionNachId(sync.tisch?.missionId ?? geraet.missionId);
  const testspieler = daten.charaktere.filter((c) => c.istTest);

  function testmodus(an: boolean) {
    setzeGeraet((g) => setzeTestmodus(g, an));
    if (an) setzeDaten((d) => ({ ...d, charaktere: testspielerErgaenzen(d.charaktere, geraet.id) }));
  }

  function testdatenWeg() {
    const e = testdatenLoeschen(daten.charaktere, geraet);
    setzeDaten((d) => ({ ...d, charaktere: e.charaktere }));
    setzeGeraet(() => (geraet.testmodus ? { ...e.geraet, testmodus: false } : e.geraet));
    zeige('Testdaten gelöscht.');
  }

  return (
    <Page title="Leitung">
      <Section title="Spieltisch" />
      <List>
        <Row
          title="Spielleitung laut Sync"
          right={
            !token ? (
              <Chip kind="gray">kein Sync</Chip>
            ) : sl.art === 'ich' ? (
              <Chip>du</Chip>
            ) : sl.art === 'andere' ? (
              <Chip kind="warn">{sl.name}</Chip>
            ) : (
              <Chip kind="gray">frei</Chip>
            )
          }
        />
        <Row title="Mission" right={mission ? mission.titel : '–'} to="/" />
      </List>
      {token && sl.art !== 'ich' ? (
        <Button block onClick={() => void spielleitungAnmelden().then(() => zeige('Du bist jetzt Spielleitung.'))}>
          {sl.art === 'andere' ? `Spielleitung von ${sl.name} übernehmen` : 'Als Spielleitung eintragen'}
        </Button>
      ) : null}

      <Section title="Testmodus" />
      <Card>
        <div data-test="testmodus">
          <Check label="Testmodus (allein testen)" checked={geraet.testmodus} onChange={testmodus} />
        </div>
        <p className="muted">
          Im Testmodus kannst du über die Leiste oben als Testspieler spielen. Im echten Spiel bleibt er aus.
        </p>
        {testspieler.length ? (
          <p className="muted">Testspieler: {testspieler.map((c) => c.name).join(', ')}</p>
        ) : null}
        <div className="knopfreihe">
          <Button
            kind="secondary"
            small
            disabled={!testspieler.some((c) => !istFertig(c))}
            onClick={() => {
              for (const c of testspieler.filter((x) => !istFertig(x))) charakterSpeichern(schnellanlage(c));
              zeige('Testspieler zufällig erstellt.');
            }}
          >
            🎲 Testspieler zufällig erstellen
          </Button>
          <Button kind="danger" small disabled={!testspieler.length} onClick={testdatenWeg}>
            Testdaten löschen
          </Button>
        </div>
      </Card>

      <Section title="Kommt später" />
      <Card kind="soft">
        <p className="muted">Story-Pult, Gegnerverwaltung, Zugreihenfolge, Würfel-Kontrolle, geheime Notizen und freie Belohnungen (EP, Stat-Punkte, Gegenstände) in der Erkundung (Phasen 3 bis 6).</p>
      </Card>
      {toast}
    </Page>
  );
}
