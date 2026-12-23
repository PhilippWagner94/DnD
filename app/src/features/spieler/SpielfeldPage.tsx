import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Chip, ChipAuswahl, Empty, Page, Sheet } from '../../components/ui';
import { szeneNachId } from '../../data/missionen';
import { SZENEN_TYPEN, type Mission } from '../../data/missionen/typen';
import { AKTIONEN, eigeneWuensche, offeneAnfragen, sichtbareErzaehlung, wunschErstellen } from '../../lib/spielstand';
import type { Aktionswunsch, Charakter, ProbeAnfrage, Spielstand } from '../../lib/typen';
import { gewaehlteOption, szenenText } from '../../lib/mission';
import { verlaufMischen, type VerlaufEintrag } from '../../lib/verlauf';
import { istFertig } from '../../lib/werte';
import { sichtbareWuerfe } from '../../lib/wuerfel';
import { useSpiel, wunschSenden } from '../../store/spiel';
import { neueId, useStand } from '../../store/store';
import { useWuerfe } from '../../store/wuerfe';
import { uhrzeit, useAktuelleMission } from '../spiel/gemeinsam';
import { WuerfelBereich } from '../wuerfel/WuerfelBereich';
import { WurfZeile } from '../wuerfel/WurfZeile';
import { KampfAnsicht } from '../kampf/KampfAnsicht';
import { SpezialAnsicht } from '../spezial/SpezialAnsicht';
import { useKampf } from '../../store/kampf';
import { GebietsKarte } from '../spiel/GebietsKarte';

/**
 * Spielfeld: oben immer das, was gerade läuft (Kampfkarte, Minispiel oder Szene), darunter nur die Knöpfe
 * „Würfel“ und „Aktion“. Würfel und Aktionswunsch öffnen sich als Fenster; alles Ältere steht im Tab „Verlauf“.
 */
export default function SpielfeldPage() {
  const { geraet, daten } = useStand();
  const m = useAktuelleMission();
  const { spielstand } = useSpiel();
  const { log } = useWuerfe();
  const { stand: kampf, spezial } = useKampf();
  const [wuerfelOffen, setWuerfelOffen] = useState(false);
  const [aktionOffen, setAktionOffen] = useState(false);
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const figurId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const figur = daten.charaktere.find((c) => c.id === figurId && istFertig(c));
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  const anfragen = figur ? offeneAnfragen(s, figur.id, log) : [];

  const kampfAktiv = kampf && !kampf.ende ? kampf : null;
  const spezialAktiv = spezial && !spezial.ende ? spezial : null;
  const laeuft = kampfAktiv || spezialAktiv;

  return (
    <Page title="Spielfeld">
      {kampfAktiv ? <KampfAnsicht s={kampfAktiv} /> : null}
      {spezialAktiv ? <SpezialAnsicht s={spezialAktiv} /> : null}
      {istSL ? (
        laeuft ? null : (
          <>
            {m && s ? <SlSzenenKarte m={m} s={s} /> : null}
            <Card kind="soft">
              <p className="muted">Gerade läuft kein Kampf und kein Minispiel. Szenen, Kämpfe und Minispiele startest du im Pult.</p>
            </Card>
          </>
        )
      ) : !m ? (
        <Card kind="soft">
          <div className="warten" data-test="warte">
            <span className="puls" /> Warte auf Spielleitung …
          </div>
          <p className="muted" data-test="keine-mission">
            Sobald die Spielleitung eine Mission wählt, erscheint sie hier.
          </p>
        </Card>
      ) : !s ? (
        <Card kind="soft">
          <div className="eyebrow">Die Spielleitung hat gewählt</div>
          <h2 data-test="spieler-mission">{m.titel}</h2>
          <p>{m.untertitel}</p>
          <p className="muted" data-test="warte-start">
            Warte, bis die Spielleitung die Mission startet.
          </p>
        </Card>
      ) : laeuft ? null : (
        <Szene m={m} s={s} figur={figur} />
      )}

      {anfragen.map((a) => (
        <AnfrageHinweis key={a.id} a={a} onOeffnen={() => setWuerfelOffen(true)} />
      ))}

      <div className="spielfeld-knoepfe">
        <Button onClick={() => setWuerfelOffen(true)}>
          <span data-test="wuerfel-oeffnen">🎲 Würfel</span>
        </Button>
        {!istSL && s && figur && !laeuft ? (
          <Button kind="secondary" onClick={() => setAktionOffen(true)}>
            <span data-test="aktion-oeffnen">✋ Aktion</span>
          </Button>
        ) : null}
      </div>
      <p className="muted klein mitte">
        Erzählung und alle Würfe: <Link to="/verlauf">Verlauf</Link>
      </p>

      <Sheet offen={wuerfelOffen} onClose={() => setWuerfelOffen(false)} titel={anfragen.length ? 'Probe würfeln' : 'Würfel'}>
        <WuerfelBereich anfragen={anfragen} logMax={5} />
      </Sheet>
      {s && figur ? (
        <Sheet offen={aktionOffen} onClose={() => setAktionOffen(false)} titel="Was möchtest du tun?">
          <AktionsWunsch s={s} figur={figur} />
        </Sheet>
      ) : null}
    </Page>
  );
}

function AnfrageHinweis({ a, onOeffnen }: { a: ProbeAnfrage; onOeffnen: () => void }) {
  return (
    <Card kind="warn">
      <div className="anfrage" data-test="anfrage-hinweis">
        <div>
          <div className="eyebrow">Probe von der Spielleitung</div>
          <b>{a.anlass}</b>
        </div>
        <Button onClick={onOeffnen}>
          <span data-test="anfrage-oeffnen">🎲 Würfeln</span>
        </Button>
      </div>
    </Card>
  );
}

/** Aktuelle Szene mit den letzten Sätzen der Erzählung und der Antwort auf den eigenen Wunsch. */
function Szene({ m, s, figur }: { m: Mission; s: Spielstand; figur?: Charakter }) {
  const { wuensche } = useSpiel();
  const szene = szeneNachId(m, s.szeneId);
  const erz = sichtbareErzaehlung(s, figur?.id ?? '').filter((e) => !(e.art === 'szene' && e.szeneId === s.szeneId));
  const neueste = [...erz].reverse().slice(0, 3);
  const eigene = figur ? eigeneWuensche(wuensche, s, figur.id).slice(0, 2) : [];
  return (
    <>
      {szene ? <GebietsKarte missionId={m.id} szeneId={szene.id} titel={szene.titel} text={szene.vorlesetext} art={szene.gebiet} eigenesBild={szene.bild} /> : null}
      {szene ? (
        <Card>
          <div data-test="szene">
            <div className="eyebrow">
              {m.titel} · {SZENEN_TYPEN[szene.typ].symbol} {SZENEN_TYPEN[szene.typ].name}
            </div>
            <h2>{szene.titel}</h2>
            <p className="vorlesen">{szenenText(szene, s.merker)}</p>
            {(szene.entscheidungen ?? []).map((e) => {
              const wahl = gewaehlteOption(e.optionen, s.merker);
              return (
                <div key={e.id} className="auswahl-text" data-test="spieler-entscheidung">
                  <b>⚖️ {e.frage}</b>
                  {wahl ? (
                    <p>✔ {wahl.text}</p>
                  ) : (
                    <ul>
                      {e.optionen.map((o) => (
                        <li key={o.merker}>{o.text}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            {szene.wahl?.length && !szene.wahl.some((w) => w.nur || /gelingt|scheitert|klappt|schief/.test(w.text)) ? (
              <div className="auswahl-text">
                <b>🧭 Wohin?</b>
                <ul>
                  {szene.wahl.map((w) => (
                    <li key={w.ziel}>{w.text}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}
      {neueste.length ? (
        <div className="erzaehlung" data-test="erzaehlung">
          {neueste.map((e) => (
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
        </div>
      ) : null}
      {eigene.length ? <EigeneWuensche eigene={eigene} /> : null}
    </>
  );
}

function EigeneWuensche({ eigene }: { eigene: ReturnType<typeof eigeneWuensche> }) {
  return (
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
  );
}

export function AktionsWunsch({ s, figur }: { s: Spielstand; figur: Charakter }) {
  const { geraet } = useStand();
  const [art, setArt] = useState<Aktionswunsch['art']>('untersuchen');
  const [text, setText] = useState('');
  const [fehler, setFehler] = useState('');
  const [gesendet, setGesendet] = useState(false);

  function senden() {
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
      setGesendet(true);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Fehler');
    }
  }

  return (
    <>
      <div className="chips">
        {AKTIONEN.map((a) => (
          <button key={a.art} className={`chip-btn ${a.art === art ? 'on' : ''}`} onClick={() => setArt(a.art)}>
            {a.symbol} {a.name}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Beschreibe kurz</span>
        <textarea data-test="wunsch-text" rows={2} value={text} onChange={(e) => (setText(e.target.value), setGesendet(false))} placeholder="z. B. Ich untersuche das Treibholz am Ufer." />
      </label>
      {fehler ? <p className="fehlertext">{fehler}</p> : null}
      {gesendet ? <p className="muted">✔ Gesendet. Die Antwort erscheint auf dem Spielfeld.</p> : null}
      <Button block disabled={!text.trim()} onClick={senden}>
        <span data-test="wunsch-senden">An die Spielleitung senden</span>
      </Button>
    </>
  );
}

type VerlaufFilter = 'alles' | 'erzaehlung' | 'wurf';

const VERLAUF_SEITE = 60;

/** Verlauf: Erzählung und Würfe gemischt nach Zeit, neueste zuerst. */
export function VerlaufPage() {
  const { geraet, daten } = useStand();
  const m = useAktuelleMission();
  const { spielstand } = useSpiel();
  const { log, verdeckt, missionId } = useWuerfe();
  const [filter, setFilter] = useState<VerlaufFilter>('alles');
  const [anzahl, setAnzahl] = useState(VERLAUF_SEITE);
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  const wer = geraet.aktiveRolle.art === 'spielleitung' ? 'spielleitung' : (geraet.aktiveRolle.id ?? '');
  const alleWuerfe = istSL ? [...log, ...verdeckt.filter((w) => w.missionId === missionId)] : log;
  const wuerfe = sichtbareWuerfe(alleWuerfe, { istSpielleitung: istSL, anzahl: alleWuerfe.length }).filter((w) => !s?.start || w.zeit >= s.start);
  const liste = verlaufMischen(sichtbareErzaehlung(s, wer), wuerfe).filter((x) => filter === 'alles' || x.art === filter);
  const tag = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const sicht = liste.slice(0, anzahl);
  const zeile = (x: VerlaufEintrag) =>
    x.art === 'wurf' ? (
      <WurfZeile w={x.w} />
    ) : (
      <div className={`eintrag ${x.e.art}`}>
        <small className="muted">
          {uhrzeit(x.e.zeit)}
          {x.e.an?.length ? ` · 🤫 ${istSL ? `an ${x.e.an.map((id) => daten.charaktere.find((c) => c.id === id)?.name ?? '?').join(', ')}` : 'nur für dich'}` : ''}
        </small>
        <p>
          {x.e.art === 'szene' && m ? <b>{szeneNachId(m, x.e.szeneId ?? '')?.titel}: </b> : null}
          {x.e.text}
        </p>
      </div>
    );
  return (
    <Page title="Verlauf">
      {m ? <div className="eyebrow">{m.titel} · Neuestes oben</div> : null}
      <div data-test="verlauf-filter">
        <ChipAuswahl<VerlaufFilter>
          optionen={[
            { value: 'alles', label: 'Alles' },
            { value: 'erzaehlung', label: '📖 Erzählung' },
            { value: 'wurf', label: '🎲 Würfe' },
          ]}
          wert={filter}
          onChange={setFilter}
        />
      </div>
      {sicht.length ? (
        <div className="erzaehlung verlauf-liste" data-test="verlauf-erzaehlung">
          {sicht.map((x, i) => (
            <div key={`${x.art}:${x.id}`}>
              {i === 0 || tag(x.zeit) !== tag(sicht[i - 1].zeit) ? <div className="verlauf-tag">{tag(x.zeit)}</div> : null}
              {zeile(x)}
            </div>
          ))}
        </div>
      ) : (
        <Empty>Hier stehen Erzählung und Würfe, sobald etwas passiert.</Empty>
      )}
      {liste.length > anzahl ? (
        <Button block kind="secondary" onClick={() => setAnzahl(anzahl + VERLAUF_SEITE)}>
          Ältere anzeigen ({liste.length - anzahl})
        </Button>
      ) : null}
    </Page>
  );
}

/** Spielleitung sieht auf der Karte dieselbe Gebietskarte wie die Spieler. */
function SlSzenenKarte({ m, s }: { m: Mission; s: Spielstand }) {
  const szene = szeneNachId(m, s.szeneId);
  if (!szene) return null;
  return (
    <>
      <GebietsKarte missionId={m.id} szeneId={szene.id} titel={szene.titel} text={szene.vorlesetext} art={szene.gebiet} eigenesBild={szene.bild} />
      <p className="muted klein mitte">
        {m.titel} · {szene.titel}
      </p>
    </>
  );
}
