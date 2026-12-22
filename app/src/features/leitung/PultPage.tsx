import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Chip, Empty, Page, Section, SelectField, TextArea, useToast } from '../../components/ui';
import { STATS } from '../../data/balance';
import { GEGNER } from '../../data/bilder';
import { szeneNachId, szenenReihenfolge } from '../../data/missionen';
import { SZENEN_TYPEN, type Mission, type Szene } from '../../data/missionen/typen';
import {
  AKTIONEN,
  anfrageErgebnisse,
  anfrageSchliessen,
  erzaehlen,
  offeneWuensche,
  szeneFreigeben,
  wunschErledigen,
} from '../../lib/spielstand';
import type { Aktionswunsch, Spielstand } from '../../lib/typen';
import { aufstellen, bodenRaten, karteErzeugen, reihenfolgeBestimmen } from '../../lib/kampf';
import { offeneFolgen, rueckstandLoeschen } from '../../lib/folgen';
import { kampfGruppen, probeSchwierigkeit, szenenText, wahlPasst, wennAktiv } from '../../lib/mission';
import { cryptoZufall } from '../../lib/wuerfel';
import { kampfAktion, useKampf } from '../../store/kampf';
import { SPEZIAL_NAME, spezialAufbauen, type SpezialVorgabe } from '../../lib/spezial';
import { spielAendern, useSpiel } from '../../store/spiel';
import { holeStand, neueId, useStand } from '../../store/store';
import { useWuerfe } from '../../store/wuerfe';
import { BelohnenSheet, type BelohnenVorgabe } from '../spiel/BelohnenSheet';
import { Empfaenger, uhrzeit, useAktuelleMission, useMitspieler } from '../spiel/gemeinsam';
import { EntscheidungenBereich, MissionStart } from './Entscheidungen';
import { OffeneFolgenBereich } from '../spiel/FolgenKarte';
import { ProbeSheet, type ProbeVorgabe } from '../spiel/ProbeSheet';
import { WurfZeile } from '../wuerfel/WurfZeile';

/** Story-Pult der Spielleitung (KONZEPT Abschnitte 5, 8, 11, 25): Szenen freigeben, erzählen, Wünsche beantworten, Proben anfordern, belohnen. */
export default function PultPage() {
  const m = useAktuelleMission();
  const { spielstand } = useSpiel();
  const [toast, zeige] = useToast();

  const laeuft = m && spielstand?.missionId === m.id ? spielstand : null;

  return (
    <Page title="Pult">
      {!m ? (
        <Card>
          <p>Noch keine Mission gewählt.</p>
          <Link className="btn block" to="/missionen">
            Mission wählen
          </Link>
        </Card>
      ) : !laeuft ? (
        <MissionStart key={m.id} m={m} />
      ) : (
        <Laufend m={m} s={laeuft} zeige={zeige} />
      )}
      {toast}
    </Page>
  );
}

function Laufend({ m, s, zeige }: { m: Mission; s: Spielstand; zeige: (t: string) => void }) {
  const { wuensche } = useSpiel();
  const { log } = useWuerfe();
  const liste = useMitspieler();
  const [text, setText] = useState('');
  const [an, setAn] = useState<string[]>([]);
  const [belohnen, setBelohnen] = useState<BelohnenVorgabe | null>(null);
  const [probe, setProbe] = useState<ProbeVorgabe | null>(null);
  const szene = szeneNachId(m, s.szeneId)!;
  const offen = offeneWuensche(wuensche, s);
  const anfragen = s.anfragen.filter((a) => !a.geschlossen);
  const von = () => holeStand().geraet.id;
  const name = (id: string) => liste.find((c) => c.id === id)?.name ?? '?';

  function freigeben(ziel: string) {
    spielAendern((x) => (x ? szeneFreigeben(x, m, ziel, von(), neueId()) : x));
    zeige(`Szene „${szeneNachId(m, ziel)?.titel}“ freigegeben.`);
  }

  function senden() {
    if (!text.trim()) return;
    spielAendern((x) => (x ? erzaehlen(x, text, an, von(), neueId()) : x));
    setText('');
    zeige(an.length ? `Geflüstert an ${an.map(name).join(', ')}.` : 'An alle gesendet.');
  }

  return (
    <>
      <KampfHinweis />
      <SpezialHinweis />
      <OffeneFolgenBereich offen={offeneFolgen(s, log)} zeige={zeige} />
      <Section title="Aktuelle Szene" />
      <SzenenKarte szene={szene} m={m} merker={s.merker} onProbe={(p) => setProbe(p)} onBelohnen={(v) => setBelohnen(v)} />
      <EntscheidungenBereich key={szene.id} szene={szene} merker={s.merker} zeige={zeige} />
      {szene.folgeszenen.length ? (
        <div className="weiter-knoepfe">
          {szene.folgeszenen.map((id) => {
            const ziel = szeneNachId(m, id);
            const wahl = szene.wahl?.find((w) => w.ziel === id);
            const passt = wahlPasst(wahl, s.merker);
            return (
              <Button key={id} kind="secondary" block onClick={() => freigeben(id)}>
                <span data-test={`weiter-${id}`}>
                  ➡ {ziel?.titel ?? id}
                  {wahl ? <small className="muted"> ({wahl.text})</small> : null}
                  {wahl?.nur ? <small>{passt ? ' ⭐ passt zu eurem Weg' : ' – passt nicht zu eurem Weg'}</small> : null}
                  {wahl?.vorschau ? <small className="muted wahl-vorschau">🔒 {wahl.vorschau}</small> : null}
                </span>
              </Button>
            );
          })}
        </div>
      ) : (
        <Card kind="soft">
          <p>Letzte Szene der Mission.</p>
        </Card>
      )}
      <details className="klein-details">
        <summary>Andere Szene freigeben</summary>
        <SelectField<string>
          label="Szene"
          value={s.szeneId}
          onChange={(id) => freigeben(id)}
          options={szenenReihenfolge(m).map((x) => ({ value: x.id, label: `${SZENEN_TYPEN[x.typ].symbol} ${x.titel}` }))}
        />
      </details>
      <details className="klein-details" data-test="mission-neu">
        <summary>Mission neu beginnen …</summary>
        <MissionStart key={s.start} m={m} neu />
      </details>

      <div className="knopfreihe gross">
        <Button onClick={() => setBelohnen({})}>
          <span data-test="belohnen">🎁 Belohnen</span>
        </Button>
        <Button kind="secondary" onClick={() => setProbe({})}>
          <span data-test="probe-anfordern">🎲 Probe anfordern</span>
        </Button>
      </div>

      <Section title={`Aktionswünsche${offen.length ? ` (${offen.length})` : ''}`} />
      {offen.length ? (
        offen.map((w) => <WunschKarte key={w.id} w={w} s={s} onProbe={setProbe} onBelohnen={setBelohnen} />)
      ) : (
        <Empty>Keine offenen Wünsche. Spieler schlagen hier vor, was sie tun möchten.</Empty>
      )}

      {anfragen.length ? (
        <>
          <Section title="Offene Proben" />
          {anfragen.map((a) => {
            const ergebnisse = anfrageErgebnisse(a, log);
            return (
              <Card key={a.id}>
                <div className="zeile-kopf">
                  <b>
                    {a.anlass}: {STATS.find((x) => x.id === a.stat)?.name} gegen {a.schwierigkeit}
                  </b>
                  <small className="muted">{a.an.length ? a.an.map(name).join(', ') : 'alle'}</small>
                </div>
                {ergebnisse.length ? (
                  <div className="list" data-test="probe-ergebnisse">
                    {ergebnisse.map((w) => (
                      <WurfZeile key={w.id} w={w} />
                    ))}
                  </div>
                ) : (
                  <p className="muted">Noch niemand hat gewürfelt.</p>
                )}
                <Button small kind="secondary" onClick={() => spielAendern((x) => (x ? anfrageSchliessen(x, a.id, von()) : x))}>
                  Probe schließen
                </Button>
              </Card>
            );
          })}
        </>
      ) : null}

      <Section title="Erzählen" />
      <Card>
        <div data-test="erzaehlen">
          <TextArea label="Text" value={text} onChange={setText} rows={3} placeholder="Was passiert? Was sehen die Figuren?" />
        </div>
        <span className="feldname">An</span>
        <Empfaenger liste={liste} wert={an} onChange={setAn} />
        <p className="muted klein">Einzelne Namen = flüstern, nur sie sehen den Text.</p>
        <Button block disabled={!text.trim()} onClick={senden}>
          <span data-test="erzaehlen-senden">Senden</span>
        </Button>
      </Card>

      <p className="muted klein mitte">
        Alles, was erzählt und gewürfelt wurde (auch Geflüstertes mit Empfänger): <Link to="/verlauf">Verlauf</Link>
      </p>

      <BelohnenSheet offen={!!belohnen} vorgabe={belohnen ?? undefined} onClose={() => setBelohnen(null)} fertig={zeige} />
      <ProbeSheet offen={!!probe} vorgabe={probe ?? undefined} onClose={() => setProbe(null)} fertig={zeige} />
    </>
  );
}

function KampfHinweis() {
  const { stand } = useKampf();
  if (!stand || stand.ende) return null;
  return (
    <Card kind="warn">
      <p>
        ⚔️ Kampf läuft: <b>{stand.titel}</b>, Runde {stand.runde}.
      </p>
      <Link className="btn block" to="/spielfeld">
        Zur Kampfkarte
      </Link>
    </Card>
  );
}

function SpezialHinweis() {
  const { spezial } = useKampf();
  if (!spezial || spezial.ende) return null;
  const t = SPEZIAL_NAME[spezial.aufbau.typ];
  return (
    <Card kind="warn">
      <p>
        {t.symbol} {t.name} läuft: <b>{spezial.titel}</b>
      </p>
      <Link className="btn block" to="/spielfeld">
        Zum Spielfeld
      </Link>
    </Card>
  );
}

/** Startet ein Spezialfeld; Werte der Figuren und Zufall werden beim Start festgeschrieben. */
function useSpezialStart() {
  const { geraet } = useStand();
  const mitspieler = useMitspieler();
  const { spielstand } = useSpiel();
  const navigate = useNavigate();
  return {
    bereit: mitspieler.length > 0,
    starten(titel: string, vorgabe: SpezialVorgabe) {
      const aufbau = spezialAufbauen(vorgabe, mitspieler, cryptoZufall, spielstand?.rueckstand);
      if (vorgabe.typ === 'rennen') spielAendern((s) => (s ? rueckstandLoeschen(s, geraet.id) : s));
      kampfAktion({ art: 'spStart', kampfId: neueId(), titel, aufbau, istTest: geraet.testmodus || undefined });
      navigate('/spielfeld');
    },
  };
}

function SpezialStarten({ titel, vorgabe }: { titel: string; vorgabe: SpezialVorgabe }) {
  const { spezial } = useKampf();
  const navigate = useNavigate();
  const { bereit, starten } = useSpezialStart();
  const t = SPEZIAL_NAME[vorgabe.typ];
  const laeuft = spezial && !spezial.ende;
  return (
    <div className="probe-vorschlag">
      <span>
        {t.symbol} {t.name}
      </span>
      {laeuft ? (
        <Button small kind="secondary" onClick={() => navigate('/spielfeld')}>
          Zum Spielfeld
        </Button>
      ) : (
        <Button small disabled={!bereit} onClick={() => starten(titel, vorgabe)}>
          <span data-test="spezial-starten">{t.name} starten</span>
        </Button>
      )}
    </div>
  );
}

/** Jedes Minispiel auch frei, ohne Vorgabe in der Szene. */
function FreiesMinispiel({ titel }: { titel: string }) {
  const { bereit, starten } = useSpezialStart();
  const { spezial } = useKampf();
  if (spezial && !spezial.ende) return null;
  return (
    <details className="klein-details">
      <summary>Minispiel starten …</summary>
      <div className="knopfreihe">
        <Button small kind="secondary" disabled={!bereit} onClick={() => starten(`${titel}: Wettlauf`, { typ: 'rennen' })}>
          🏁 Rennen
        </Button>
        <Button small kind="secondary" disabled={!bereit} onClick={() => starten(`${titel}: Labyrinth`, { typ: 'labyrinth' })}>
          🌀 Labyrinth
        </Button>
        <Button small kind="secondary" disabled={!bereit} onClick={() => starten(`${titel}: Schloss`, { typ: 'raetsel' })}>
          🔐 Rätsel
        </Button>
      </div>
    </details>
  );
}

function KampfStarten({ szene, merker = [] }: { szene: Szene; merker?: string[] }) {
  const { stand } = useKampf();
  const { geraet } = useStand();
  const mitspieler = useMitspieler();
  const navigate = useNavigate();
  const laeuft = stand && !stand.ende;
  const gruppen = kampfGruppen(szene, merker, mitspieler.length);
  function starten() {
    const gelaende = szene.boden ? (szene.boden === 'schnee' ? 'schnee' : 'normal') : /schnee|eis|frost|kälte/i.test(szene.vorlesetext + (szene.regeln ?? []).join(' ')) ? 'schnee' : 'normal';
    const boden = szene.boden ?? (gelaende === 'schnee' ? 'schnee' : bodenRaten(`${szene.titel} ${szene.vorlesetext}`));
    const karte = karteErzeugen(Math.floor(cryptoZufall() * 1e9), gelaende, 8, 10, boden);
    const teilnehmer = aufstellen(karte, mitspieler, gruppen);
    const { reihenfolge, wuerfe } = reihenfolgeBestimmen(teilnehmer, () => 1 + Math.floor(cryptoZufall() * 6));
    kampfAktion({ art: 'start', kampfId: neueId(), titel: szene.titel, karte, teilnehmer, reihenfolge, initiative: wuerfe, istTest: geraet.testmodus || undefined });
    navigate('/spielfeld');
  }
  return (
    <div className="probe-vorschlag">
      <span>⚔️ {gruppen.map((g) => `${g.anzahl}× ${GEGNER[g.gegner].name} (${g.leben} ❤️)`).join(', ')}</span>
      {laeuft ? (
        <Button small kind="secondary" onClick={() => navigate('/spielfeld')}>
          Zum Kampf
        </Button>
      ) : (
        <Button small disabled={!mitspieler.length} onClick={starten}>
          <span data-test="kampf-starten">Kampf starten</span>
        </Button>
      )}
    </div>
  );
}

function SzenenKarte({ szene, m, merker, onProbe, onBelohnen }: { szene: Szene; m: Mission; merker?: string[]; onProbe: (p: ProbeVorgabe) => void; onBelohnen: (v: BelohnenVorgabe) => void }) {
  const typ = SZENEN_TYPEN[szene.typ];
  const aktiv = wennAktiv(szene, merker);
  const b = szene.belohnung;
  return (
    <Card>
      <div data-test="pult-szene">
        <div className="eyebrow">
          {m.titel} · {typ.symbol} {typ.name}
        </div>
        <h2>{szene.titel}</h2>
        <p className="vorlesen">{szenenText(szene, merker)}</p>
        {aktiv.filter((w) => w.nurSL).map((w) => (
          <p key={w.text} className="geheim">
            🔗 {w.text}
          </p>
        ))}
        {aktiv.flatMap((w) => w.gegenstaende ?? []).map((g, i) => (
          <div key={`${g}-${i}`} className="probe-vorschlag">
            <span>🎁 {g}</span>
            <Button small kind="secondary" onClick={() => onBelohnen({ gegenstand: g, grund: szene.titel })}>
              Vergeben
            </Button>
          </div>
        ))}
        {szene.geheim ? <p className="geheim">🔒 {szene.geheim}</p> : null}
        {szene.regeln?.length ? (
          <ul className="regeln">
            {szene.regeln.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
        {szene.proben?.map((p) => {
          const schwer = probeSchwierigkeit(p, merker);
          return (
          <div key={p.wofuer} className="probe-vorschlag">
            <div>
              <b>{p.wofuer}</b> · {STATS.find((x) => x.id === p.stat)?.name} {schwer.wert}
              {schwer.gruende.length ? <small className="muted"> (statt {p.schwierigkeit}: {schwer.gruende.join(', ')})</small> : null}
              <small className="muted">
                <br />✔ {p.erfolg}
                <br />✘ {p.misserfolg}
              </small>
            </div>
            <Button small kind="secondary" onClick={() => onProbe({ stat: p.stat, schwierigkeit: schwer.wert, anlass: p.wofuer, folgen: p.folgen })}>
              Anfordern
            </Button>
          </div>
          );
        })}
        {szene.spezial ? <SpezialStarten titel={szene.titel} vorgabe={szene.spezial} /> : szene.gegner?.length ? <KampfStarten szene={szene} merker={merker} /> : null}
        {!szene.spezial ? <FreiesMinispiel titel={szene.titel} /> : null}
        {szene.niederlage ? <p className="geheim">💀 Falls ihr verliert: {szene.niederlage}</p> : null}
        {b ? (
          <>
            {b.text ? <p className="muted klein">🏆 {b.text}</p> : null}
            {b.ep ? (
              <div className="probe-vorschlag">
                <span>⭐ {b.ep} EP</span>
                <Button small kind="secondary" onClick={() => onBelohnen({ ep: b.ep, grund: szene.titel })}>
                  <span data-test="szene-ep">Vergeben</span>
                </Button>
              </div>
            ) : null}
            {(b.gegenstaende ?? []).map((g) => (
              <div key={g} className="probe-vorschlag">
                <span>🎁 {g}</span>
                <Button small kind="secondary" onClick={() => onBelohnen({ gegenstand: g, grund: szene.titel })}>
                  Vergeben
                </Button>
              </div>
            ))}
          </>
        ) : null}
      </div>
    </Card>
  );
}

function WunschKarte({ w, s, onProbe, onBelohnen }: { w: Aktionswunsch; s: Spielstand; onProbe: (p: ProbeVorgabe) => void; onBelohnen: (v: BelohnenVorgabe) => void }) {
  const [antwort, setAntwort] = useState('');
  const [nurIhm, setNurIhm] = useState(false);
  const aktion = AKTIONEN.find((a) => a.art === w.art);
  const von = () => holeStand().geraet.id;
  return (
    <Card>
      <div className="wunsch" data-test="wunsch">
        <div className="zeile-kopf">
          <b>
            {aktion?.symbol} {w.name}
            {w.istTest ? <Chip kind="gray">Test</Chip> : null}
          </b>
          <small className="muted">{uhrzeit(w.zeit)}</small>
        </div>
        <p>{w.text}</p>
        <label className="field">
          <span>Antwort</span>
          <textarea data-test="wunsch-antwort" rows={2} value={antwort} onChange={(e) => setAntwort(e.target.value)} placeholder="Was passiert?" />
        </label>
        <label className="check">
          <input type="checkbox" checked={nurIhm} onChange={(e) => setNurIhm(e.target.checked)} />
          <span>nur {w.name} sieht die Antwort</span>
        </label>
        <div className="knopfreihe">
          <Button
            small
            disabled={!antwort.trim()}
            onClick={() => spielAendern((x) => (x ? erzaehlen(x, antwort, nurIhm ? [w.wer] : [], von(), neueId(), new Date(), 'antwort', w.id) : x))}
          >
            <span data-test="wunsch-antworten">Antworten</span>
          </Button>
          <Button small kind="secondary" onClick={() => onProbe({ an: [w.wer], anlass: w.text.slice(0, 60) })}>
            Probe
          </Button>
          <Button small kind="secondary" onClick={() => onBelohnen({ an: [w.wer], ep: 10, grund: w.text.slice(0, 60) })}>
            Belohnen
          </Button>
          <Button small kind="secondary" onClick={() => spielAendern((x) => (x ? wunschErledigen(x, w.id, von()) : x))}>
            Erledigt
          </Button>
        </div>
        {s.szeneId !== w.szeneId && w.szeneId ? <small className="muted">aus einer früheren Szene</small> : null}
      </div>
    </Card>
  );
}
