import { Button, Card, Check, Chip, List, Row, Section, useToast } from '../../components/ui';
import { missionNachId } from '../../data/missionen';
import { setzeTestmodus, testdatenLoeschen, testspielerErgaenzen } from '../../lib/rolle';
import { istFertig, schnellanlage } from '../../lib/werte';
import { spielleitungStatus } from '../../lib/tisch';
import { charakterSpeichern, setzeDaten, setzeGeraet, useStand } from '../../store/store';
import { useLan } from '../../store/lan';
import { spielleitungAnmelden, useSync, wlanModus } from '../../store/sync';

function WlanKarte({ an }: { an: boolean }) {
  const lan = useLan();
  return (
    <Card>
      <div data-test="wlan">
        <Check label="📶 WLAN-Modus: dieses Handy ist Host" checked={an} onChange={(v) => void wlanModus(v)} />
      </div>
      <p className="muted klein">
        Alle im selben WLAN verbinden sich direkt mit diesem Handy. Nur dieses Handy gleicht dann etwa jede Minute mit GitHub ab. Bitte die App offen
        und das Handy entsperrt lassen; wer keine Verbindung bekommt, spielt automatisch über GitHub weiter.
      </p>
      {an ? (
        <p data-test="wlan-verbunden">
          {lan.verbunden.length ? `Verbunden: ${lan.verbunden.map((v) => v.name || 'Handy').join(', ')}` : 'Noch kein Handy verbunden.'}
        </p>
      ) : null}
    </Card>
  );
}

/** Spieltisch und Testmodus (unten im Pult). */
export function TischUndTest() {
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
    <>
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
        <Row title="Mission" right={mission ? mission.titel : '–'} to="/missionen" />
      </List>
      {token && sl.art !== 'ich' ? (
        <Button block onClick={() => void spielleitungAnmelden().then(() => zeige('Du bist jetzt Spielleitung.'))}>
          {sl.art === 'andere' ? `Spielleitung von ${sl.name} übernehmen` : 'Als Spielleitung eintragen'}
        </Button>
      ) : null}

      {token && sl.art === 'ich' ? <WlanKarte an={!!sync.tisch?.lan} /> : null}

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

      {toast}
    </>
  );
}
