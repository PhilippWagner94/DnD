import { useRef, useState } from 'react';
import { Button, Card, Chip, List, Page, Row, Section, TextField, useToast } from '../../components/ui';
import { backupDateiname, BackupFehler } from '../../lib/backup';
import { erstelleClient, REPO, SyncFehler, type VerbindungsDatei } from '../../lib/githubSync';
import { rolleZuruecksetzen } from '../../lib/rolle';
import { limitHinweis } from '../../lib/takt';
import { useLan } from '../../store/lan';
import { TischUndTest } from '../leitung/LeitungPage';
import { exportieren, importieren, setzeGeraet, setzeSyncInfo, setzeToken, useStand } from '../../store/store';
import { spielleitungAbmelden, syncTesten, tageBisAblauf, tokenGeaendert, useSync } from '../../store/sync';

const STATUS_TEXT = { aus: 'nicht verbunden', laeuft: 'verbinde …', ok: 'verbunden', fehler: 'Fehler' } as const;

function zeit(iso?: string) {
  return iso ? new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' }) : '–';
}

/** Einstellungen: Name, Rolle, Token und Sync, Backup. */
export default function EinstellungenPage() {
  const { geraet, token, syncInfo } = useStand();
  const sync = useSync();
  const lan = useLan();
  const [toast, zeige] = useToast();
  const [eingabe, setEingabe] = useState(token);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [geraete, setGeraete] = useState<VerbindungsDatei | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const datei = useRef<HTMLInputElement>(null);
  const tage = tageBisAblauf(syncInfo.tokenAblauf);
  const hinweis = limitHinweis(sync.limit, Date.now());

  async function tokenTesten() {
    setBeschaeftigt(true);
    setTest(null);
    try {
      const v = await erstelleClient({ token: eingabe }).testeVerbindung();
      setzeToken(eingabe);
      setzeSyncInfo({ tokenAblauf: v.ablauf });
      tokenGeaendert();
      setTest({ ok: true, text: `Repo ${REPO.name} erreichbar, Schreibrecht vorhanden.${v.ablauf ? ` Token gültig bis ${new Date(v.ablauf).toLocaleDateString('de-DE')}.` : ''}` });
    } catch (e) {
      setTest({ ok: false, text: e instanceof SyncFehler ? e.message : 'Test fehlgeschlagen.' });
    } finally {
      setBeschaeftigt(false);
    }
  }

  async function syncPruefen() {
    setBeschaeftigt(true);
    try {
      setGeraete(await syncTesten());
      zeige('Testdatei geschrieben.');
    } catch (e) {
      zeige(e instanceof SyncFehler ? e.message : 'Sync-Test fehlgeschlagen.');
    } finally {
      setBeschaeftigt(false);
    }
  }

  function backupSpeichern() {
    const text = JSON.stringify(exportieren(), null, 1);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupDateiname();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function backupLaden(f: File | undefined) {
    if (!f) return;
    try {
      const b = importieren(await f.text());
      zeige(`Backup vom ${zeit(b.exportiert)} geladen (${b.daten.charaktere.length} Charaktere).`);
    } catch (e) {
      zeige(e instanceof BackupFehler ? e.message : 'Datei konnte nicht gelesen werden.');
    }
    if (datei.current) datei.current.value = '';
  }

  return (
    <Page title="Mehr">
      {geraet.rolle === 'spielleitung' && geraet.aktiveRolle.art === 'spielleitung' ? <TischUndTest /> : null}
      <Section title="Dieses Gerät" />
      <Card>
        <TextField label="Dein Name" value={geraet.name} onChange={(name) => setzeGeraet((g) => ({ ...g, name }))} />
        <p className="muted">
          Rolle: <b>{geraet.rolle === 'spielleitung' ? 'Spielleitung' : 'Spieler'}</b>
        </p>
        <Button
          kind="secondary"
          block
          onClick={() => {
            if (geraet.rolle === 'spielleitung') void spielleitungAbmelden();
            setzeGeraet(rolleZuruecksetzen);
          }}
        >
          Rolle wechseln
        </Button>
      </Card>

      <Section title="Sync mit GitHub" />
      <List>
        <Row
          title="Status"
          right={
            <Chip kind={sync.status === 'fehler' ? 'red' : sync.status === 'ok' ? undefined : 'gray'}>
              <span data-test="sync-status">{STATUS_TEXT[sync.status]}</span>
            </Chip>
          }
          sub={sync.meldung}
        />
        <Row title="Letzter Abgleich" right={zeit(syncInfo.letzterAbgleich)} />
        {lan.rolle !== 'aus' ? (
          <Row
            title="WLAN-Modus"
            right={
              <Chip kind={lan.status === 'verbunden' ? undefined : 'gray'}>
                <span data-test="wlan-status">
                  {lan.rolle === 'host' ? `Host · ${lan.verbunden.length} verbunden` : lan.status === 'verbunden' ? 'mit Spielleitung verbunden' : lan.status === 'verbinde' ? 'verbinde …' : 'über GitHub'}
                </span>
              </Chip>
            }
            sub={lan.meldung}
          />
        ) : null}
        {sync.limit ? <Row title="GitHub-Kontingent" right={`${sync.limit.rest} Abfragen übrig`} /> : null}
        {tage !== undefined ? <Row title="Token gültig" right={tage < 0 ? 'abgelaufen' : `noch ${tage} Tage`} /> : null}
      </List>
      {hinweis ? <Card kind="warn">{hinweis}</Card> : null}
      <Card>
        <TextField label="GitHub-Token (fine-grained, nur Apps_privat)" type="password" value={eingabe} onChange={setEingabe} placeholder="github_pat_…" />
        <p className="muted">
          Der Token bleibt nur auf diesem Gerät. Rechte: Repository „{REPO.name}“, Contents „Read and write“, mit Ablaufdatum.
        </p>
        <div className="knopfreihe">
          <Button disabled={beschaeftigt || !eingabe.trim()} onClick={tokenTesten}>
            Speichern und testen
          </Button>
          {token ? (
            <Button
              kind="secondary"
              onClick={() => {
                setzeToken('');
                setEingabe('');
                setTest(null);
                tokenGeaendert();
              }}
            >
              Entfernen
            </Button>
          ) : null}
        </div>
        {test ? <p className={test.ok ? 'oktext' : 'fehlertext'}>{test.text}</p> : null}
      </Card>
      {token ? (
        <Card>
          <b>Sync prüfen</b>
          <p className="muted">Schreibt dieses Gerät mit Uhrzeit in {REPO.name}/dnd/_verbindung.json. Auf einem zweiten Handy erscheinen dann beide.</p>
          <Button block disabled={beschaeftigt} onClick={syncPruefen}>
            Sync testen
          </Button>
          {geraete ? (
            <ul className="geraete">
              {Object.entries(geraete.geraete)
                .sort((a, b) => b[1].zeit.localeCompare(a[1].zeit))
                .map(([id, g]) => (
                  <li key={id}>
                    {g.name}
                    {g.rolle ? ` (${g.rolle === 'spielleitung' ? 'Spielleitung' : 'Spieler'})` : ''} – {zeit(g.zeit)}
                    {id === geraet.id ? ' · dieses Gerät' : ''}
                  </li>
                ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      <Section title="Backup" />
      <Card>
        <p className="muted">Sichert die lokalen Daten als Datei (ohne Token und PIN).</p>
        <div className="knopfreihe">
          <Button onClick={backupSpeichern}>Backup speichern</Button>
          <Button kind="secondary" onClick={() => datei.current?.click()}>
            Backup laden
          </Button>
        </div>
        <input ref={datei} type="file" accept=".json,application/json" hidden onChange={(e) => void backupLaden(e.target.files?.[0])} />
      </Card>

      <p className="version">Version {__APP_VERSION__}</p>
      {toast}
    </Page>
  );
}
