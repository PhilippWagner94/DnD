import { useState } from 'react';
import { Button, Card, Chip, Empty, Page, Section } from '../../components/ui';
import { szeneNachId } from '../../data/missionen';
import { SZENEN_TYPEN, type Mission } from '../../data/missionen/typen';
import { AKTIONEN, eigeneWuensche, offeneAnfragen, sichtbareErzaehlung, wunschErstellen } from '../../lib/spielstand';
import type { Aktionswunsch, Charakter, Spielstand } from '../../lib/typen';
import { istFertig } from '../../lib/werte';
import { useSpiel, wunschSenden } from '../../store/spiel';
import { neueId, useStand } from '../../store/store';
import { useWuerfe } from '../../store/wuerfe';
import { uhrzeit, useAktuelleMission } from '../spiel/gemeinsam';
import { WuerfelBereich } from '../wuerfel/WuerfelBereich';
import { KampfAnsicht } from '../kampf/KampfAnsicht';
import { SpezialAnsicht } from '../spezial/SpezialAnsicht';
import { useKampf } from '../../store/kampf';

/** Spielfeld: Erkundung (Szene, Erzählung, Aktionswünsche, Proben) und Würfel. Kampfkarte folgt in Phase 5. */
export default function SpielfeldPage() {
  const { geraet, daten } = useStand();
  const m = useAktuelleMission();
  const { spielstand } = useSpiel();
  const { log } = useWuerfe();
  const { stand: kampf, spezial } = useKampf();
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const figurId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const figur = daten.charaktere.find((c) => c.id === figurId && istFertig(c));
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  const anfragen = figur ? offeneAnfragen(s, figur.id, log) : [];

  const kampfAktiv = kampf && !kampf.ende ? kampf : null;
  const spezialAktiv = spezial && !spezial.ende ? spezial : null;

  if (istSL) {
    return (
      <Page title="Spielfeld">
        {kampfAktiv ? <KampfAnsicht s={kampfAktiv} /> : null}
        {spezialAktiv ? <SpezialAnsicht s={spezialAktiv} /> : null}
        {kampfAktiv || spezialAktiv ? <Section title="Würfel" /> : null}
        <WuerfelBereich />
      </Page>
    );
  }

  return (
    <Page title="Spielfeld">
      {kampfAktiv ? <KampfAnsicht s={kampfAktiv} /> : null}
      {spezialAktiv ? <SpezialAnsicht s={spezialAktiv} /> : null}
      {!m ? (
        <Card kind="soft">
          <p className="muted" data-test="keine-mission">
            Die Spielleitung hat noch keine Mission gewählt.
          </p>
        </Card>
      ) : !s ? (
        <Card kind="soft">
          <p className="muted" data-test="warte-start">
            {m.titel}: Warte, bis die Spielleitung die Mission startet.
          </p>
        </Card>
      ) : kampfAktiv || spezialAktiv ? null : (
        <Erkundung m={m} s={s} figur={figur} />
      )}
      {s && anfragen.length ? <Section title="Probe würfeln" /> : <Section title="Würfel" />}
      <WuerfelBereich anfragen={anfragen} />
    </Page>
  );
}

function Erkundung({ m, s, figur }: { m: Mission; s: Spielstand; figur?: Charakter }) {
  const { geraet } = useStand();
  const { wuensche } = useSpiel();
  const [art, setArt] = useState<Aktionswunsch['art']>('untersuchen');
  const [text, setText] = useState('');
  const [fehler, setFehler] = useState('');
  const [alles, setAlles] = useState(false);
  const szene = szeneNachId(m, s.szeneId);
  const erz = sichtbareErzaehlung(s, figur?.id ?? '').filter((e) => !(e.art === 'szene' && e.szeneId === s.szeneId));
  const eigene = figur ? eigeneWuensche(wuensche, s, figur.id).slice(0, 5) : [];

  function senden() {
    if (!figur) return;
    try {
      const w = wunschErstellen(
        {
          missionId: s.missionId,
          szeneId: s.szeneId,
          wer: figur.id,
          name: figur.name,
          geraet: geraet.id,
          art,
          text,
          istTest: figur.istTest || undefined,
          gesteuertVon: geraet.rolle === 'spielleitung' ? 'spielleitung' : undefined,
        },
        neueId(),
      );
      wunschSenden(w);
      setText('');
      setFehler('');
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Fehler');
    }
  }

  const gezeigt = alles ? [...erz].reverse() : [...erz].reverse().slice(0, 6);

  return (
    <>
      {szene ? (
        <Card>
          <div data-test="szene">
            <div className="eyebrow">
              {m.titel} · {SZENEN_TYPEN[szene.typ].symbol} {SZENEN_TYPEN[szene.typ].name}
            </div>
            <h2>{szene.titel}</h2>
            <p className="vorlesen">{szene.vorlesetext}</p>
          </div>
        </Card>
      ) : null}

      {gezeigt.length ? (
        <>
          <Section title="Was passiert" />
          <div className="erzaehlung" data-test="erzaehlung">
            {gezeigt.map((e) => (
              <div key={e.id} className={`eintrag ${e.art}`}>
                <small className="muted">
                  {uhrzeit(e.zeit)}
                  {e.an?.length ? ' · 🤫 nur für dich' : ''}
                </small>
                <p>
                  {e.art === 'szene' ? <b>{szeneNachId(m, e.szeneId ?? '')?.titel}: </b> : null}
                  {e.text}
                </p>
              </div>
            ))}
            {erz.length > 6 ? (
              <button className="link" onClick={() => setAlles(!alles)}>
                {alles ? 'weniger' : `alles anzeigen (${erz.length})`}
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      <Section title="Was möchtest du tun?" />
      {figur ? (
        <Card>
          <div className="chips">
            {AKTIONEN.map((a) => (
              <button key={a.art} className={`chip-btn ${a.art === art ? 'on' : ''}`} onClick={() => setArt(a.art)}>
                {a.symbol} {a.name}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Beschreibe kurz</span>
            <textarea data-test="wunsch-text" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Ich untersuche das Treibholz am Ufer." />
          </label>
          {fehler ? <p className="fehlertext">{fehler}</p> : null}
          <Button block disabled={!text.trim()} onClick={senden}>
            <span data-test="wunsch-senden">An die Spielleitung senden</span>
          </Button>
          {eigene.length ? (
            <div className="eigene-wuensche" data-test="eigene-wuensche">
              {eigene.map(({ wunsch, antwort, erledigt }) => (
                <div key={wunsch.id} className="eigener-wunsch">
                  <span>
                    {AKTIONEN.find((a) => a.art === wunsch.art)?.symbol} {wunsch.text}
                  </span>
                  {antwort ? <p className="antwort">↳ {antwort.text}</p> : erledigt ? <Chip kind="gray">erledigt</Chip> : <Chip kind="warn">wartet</Chip>}
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      ) : (
        <Empty>Wähle zuerst deinen Charakter, dann kannst du Aktionen vorschlagen.</Empty>
      )}
    </>
  );
}
