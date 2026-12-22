import { Portraet } from '../../components/Portraet';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Balken, Button, Chip, ChipAuswahl, Empty, Page, Sheet, useToast } from '../../components/ui';
import { BelohnenSheet, type BelohnenVorgabe } from '../spiel/BelohnenSheet';
import { STATS } from '../../data/balance';
import { itemBeschreibung } from '../../data/items';
import { skillWerte } from '../../data/skills';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { angelegt, gelernteSkills, inventarEintraege, itemSkills, ruestungsWert, SLOT_NAME } from '../../lib/ausruestung';
import { belohnungErstellen, belohnungText, type BelohnungEingabe } from '../../lib/belohnung';
import { privatVerlauf } from '../../lib/hinweise';
import { verschenken } from '../../lib/inventar';
import { darfSteuern, sichtbareCharaktere } from '../../lib/rolle';
import { erzaehlen } from '../../lib/spielstand';
import { hatGeholfen, heilen, helfen, kannHeilen, levelAbzug, nachrichtSenden, TeamFehler, unterhaltung } from '../../lib/team';
import type { Charakter, StatId } from '../../lib/typen';
import { augen } from '../../lib/wuerfel';
import { abgeleitet, gesamtWerte, istFertig, stufe } from '../../lib/werte';
import { belohnungVergeben, spielAendern, useSpiel } from '../../store/spiel';
import { lebenAendern } from '../../store/folgen';
import { useKampf } from '../../store/kampf';
import { charakterSpeichern, holeStand, neueId, useStand } from '../../store/store';
import { uhrzeit, useAktuelleMission } from '../spiel/gemeinsam';
import { AktionsWunsch } from './SpielfeldPage';

// Team-Tab (Wunsch Philipp 17.12.): Tipp auf ein Mitglied öffnet ein Menü.
// Spieler: Nachricht, Geben (Handel), Heilen; die Spielleitung steht als eigene Karte dabei (Wunsch/Nachricht an die SL).
// Spielleitung: Flüstern, Belohnen, Bestrafen (EP, Level, Leben, Stat), Löschen mit Sicherheitsabfrage.

type Menue = { art: 'mitglied'; id: string } | { art: 'spielleitung' } | null;
type Unter = 'nachricht' | 'geben' | 'fluestern' | 'strafe' | 'slheilen' | 'loeschen' | 'ansehen' | null;

function lebenVon(c: Charakter) {
  const max = abgeleitet(c, gesamtWerte(c)).leben;
  return { leben: Math.min(c.leben ?? max, max), max };
}

export default function GruppePage() {
  const { geraet, daten } = useStand();
  const liste = sichtbareCharaktere(daten.charaktere, geraet.testmodus)
    .filter(istFertig)
    .sort((a, b) => Number(a.istTest) - Number(b.istTest) || a.name.localeCompare(b.name, 'de'));
  const meinId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const ich = liste.find((c) => c.id === meinId);
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const [belohnen, setBelohnen] = useState<BelohnenVorgabe | null>(null);
  const [menue, setMenue] = useState<Menue>(null);
  const [unter, setUnter] = useState<Unter>(null);
  const [toast, zeige] = useToast();
  const m = useAktuelleMission();
  const { spielstand, wuensche } = useSpiel();
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  const ziel = menue?.art === 'mitglied' ? liste.find((c) => c.id === menue.id) : undefined;

  function schliessen() {
    setMenue(null);
    setUnter(null);
  }

  return (
    <Page title="Team">
      {!istSL && ich ? (
        <button className="mitglied sl-karte" data-test="team-spielleitung" onClick={() => setMenue({ art: 'spielleitung' })}>
          <span className="sl-krone">👑</span>
          <div className="info">
            <b>Spielleitung</b>
            <small>Tippen für Aktionswunsch oder Nachricht</small>
          </div>
          <span className="chev">›</span>
        </button>
      ) : null}
      {liste.length ? (
        <div className="gruppe" data-test="gruppe">
          {liste.map((c) => {
            const { leben, max } = lebenVon(c);
            const ungelesen = ich && c.id !== ich.id ? unterhaltung(ich, c).filter((z) => !z.ich).length : 0;
            return (
              <button key={c.id} className={`mitglied ${c.id === meinId ? 'ich' : ''}`} data-test={`team-${c.id}`} onClick={() => setMenue({ art: 'mitglied', id: c.id })}>
                <Portraet c={c} groesse={56} />
                <div className="info">
                  <b>
                    {c.name} {c.id === meinId ? <Chip>du</Chip> : null} {c.istTest ? <Chip kind="gray">Test</Chip> : null}
                    {ungelesen ? <Chip kind="warn">✉️ {ungelesen}</Chip> : null}
                  </b>
                  <small>
                    {volkNachId(c.volk)?.name} · {klasseNachId(c.klasse)?.name} · Level {stufe(c)}
                  </small>
                  <div className="leiste leben">
                    <Balken wert={leben} max={max} />
                    <small>
                      {leben}/{max}
                    </small>
                  </div>
                </div>
                <span className="chev">›</span>
              </button>
            );
          })}
        </div>
      ) : (
        <Empty>Noch keine fertigen Charaktere. Sobald Mitspieler ihren Charakter anlegen, erscheinen sie hier.</Empty>
      )}
      {istSL && liste.length ? (
        <Button block kind="secondary" onClick={() => setBelohnen({})}>
          🎁 Gruppe belohnen
        </Button>
      ) : null}

      {/* Menü für die Spielleitungs-Karte (Spieler) */}
      <Sheet offen={menue?.art === 'spielleitung'} onClose={schliessen} titel="👑 Spielleitung">
        {ich ? (
          <>
            {s ? (
              <AktionsWunsch s={s} figur={ich} />
            ) : (
              <p className="muted">Aktionswünsche und Nachrichten an die Spielleitung gehen, sobald eine Mission läuft.</p>
            )}
            <Privat eintraege={privatVerlauf(s, ich.id, wuensche)} name={ich.name} istSL={false} offen />
          </>
        ) : null}
      </Sheet>

      {/* Menü für ein Mitglied */}
      <Sheet offen={!!ziel} onClose={schliessen} titel={ziel ? `${ziel.name}${ziel.id === meinId ? ' (du)' : ''}` : ''}>
        {ziel ? (
          istSL ? (
            <SlMenue ziel={ziel} unter={unter} setUnter={setUnter} s={!!s} belohnen={() => (schliessen(), setBelohnen({ an: [ziel.id] }))} fertig={(t) => (schliessen(), zeige(t))}>
              <Privat eintraege={privatVerlauf(s, ziel.id, wuensche)} name={ziel.name} istSL />
            </SlMenue>
          ) : ich ? (
            <SpielerMenue ich={ich} ziel={ziel} unter={unter} setUnter={setUnter} szene={s ? `${s.missionId}:${s.szeneId}` : 'frei'} fertig={zeige} />
          ) : null
        ) : null}
      </Sheet>

      <BelohnenSheet offen={!!belohnen} vorgabe={belohnen ?? undefined} onClose={() => setBelohnen(null)} fertig={zeige} />
      {toast}
    </Page>
  );
}

function SpielerMenue({ ich, ziel, unter, setUnter, szene, fertig }: { ich: Charakter; ziel: Charakter; unter: Unter; setUnter: (u: Unter) => void; szene: string; fertig: (t: string) => void }) {
  const { geraet } = useStand();
  const [fehler, setFehler] = useState('');
  const selbst = ich.id === ziel.id;
  const steuerbar = darfSteuern(geraet, ich);
  const { leben, max } = lebenVon(ziel);
  const heilbar = kannHeilen(ich) && leben < max && ich.geheiltIn !== szene;

  function heil() {
    try {
      const aktuell = holeStand().daten.charaktere.find((c) => c.id === ich.id) ?? ich;
      const r = heilen(aktuell, ziel, augen('W6'), szene, neueId());
      charakterSpeichern(r.c);
      fertig(`${selbst ? 'Du heilst dich' : `Du heilst ${ziel.name}`}: +${r.menge} Leben`);
      setFehler('');
    } catch (e) {
      setFehler(e instanceof TeamFehler ? e.message : 'Heilen fehlgeschlagen.');
    }
  }

  function hilf() {
    try {
      const aktuell = holeStand().daten.charaktere.find((c) => c.id === ich.id) ?? ich;
      charakterSpeichern(helfen(aktuell, ziel, szene, neueId()));
      fertig(`Du hilfst ${ziel.name}: Vorteil auf die nächste Probe.`);
      setFehler('');
    } catch (e) {
      setFehler(e instanceof TeamFehler ? e.message : 'Helfen fehlgeschlagen.');
    }
  }

  if (unter === 'ansehen') return <Ansehen c={ziel} zurueck={() => setUnter(null)} />;
  if (unter === 'nachricht') return <Unterhaltung ich={ich} er={ziel} zurueck={() => setUnter(null)} />;
  if (unter === 'geben') return <Geben ich={ich} an={ziel} zurueck={() => setUnter(null)} fertig={fertig} />;

  return (
    <div className="list" data-test="team-menue">
      {selbst ? (
        <Link className="row" to="/charakter">
          <div className="main">
            <div className="title">🛡️ Mein Charakter</div>
            <div className="sub">Werte, Ausrüstung und Inventar</div>
          </div>
        </Link>
      ) : (
        <>
          <button className="row" data-test="menue-nachricht" disabled={!steuerbar} onClick={() => setUnter('nachricht')}>
            <div className="main">
              <div className="title">✉️ Private Nachricht</div>
              <div className="sub">Nur {ziel.name} liest mit</div>
            </div>
          </button>
          <button className="row" data-test="menue-geben" disabled={!steuerbar} onClick={() => setUnter('geben')}>
            <div className="main">
              <div className="title">🤝 Handeln</div>
              <div className="sub">Gegenstand geben (Tauschen: beide geben)</div>
            </div>
          </button>
          <button className="row" data-test="menue-helfen" disabled={!steuerbar || hatGeholfen(ich, szene)} onClick={hilf}>
            <div className="main">
              <div className="title">🙌 Helfen</div>
              <div className="sub">{hatGeholfen(ich, szene) ? 'in dieser Szene schon geholfen' : `${ziel.name} hat Vorteil auf die nächste Probe · einmal pro Szene`}</div>
            </div>
          </button>
          <button className="row" data-test="menue-ansehen" onClick={() => setUnter('ansehen')}>
            <div className="main">
              <div className="title">👁️ Ausrüstung ansehen</div>
              <div className="sub">Was {ziel.name} trägt und kann</div>
            </div>
          </button>
        </>
      )}
      {kannHeilen(ich) ? (
        <button className="row" data-test="menue-heilen" disabled={!steuerbar || !heilbar} onClick={heil}>
          <div className="main">
            <div className="title">✚ Heilen</div>
            <div className="sub">
              {leben >= max ? 'unverletzt' : ich.geheiltIn === szene ? 'in dieser Szene schon geheilt' : `W6 + Glauben/3 · ${leben}/${max} Leben · einmal pro Szene`}
            </div>
          </div>
        </button>
      ) : null}
      {fehler ? <p className="fehlertext">{fehler}</p> : null}
    </div>
  );
}

function Unterhaltung({ ich, er, zurueck }: { ich: Charakter; er: Charakter; zurueck: () => void }) {
  const [text, setText] = useState('');
  const zeilen = unterhaltung(ich, er);
  function senden() {
    if (!text.trim()) return;
    const aktuell = holeStand().daten.charaktere.find((c) => c.id === ich.id) ?? ich;
    charakterSpeichern(nachrichtSenden(aktuell, er.id, text, neueId()));
    setText('');
  }
  return (
    <div data-test="unterhaltung">
      <button className="link-btn" onClick={zurueck}>
        ‹ zurück
      </button>
      <div className="chat">
        {zeilen.length ? (
          zeilen.map((z) => (
            <p key={z.id} className={z.ich ? 'ich' : ''}>
              <small className="muted">{uhrzeit(z.zeit)} </small>
              {z.text}
            </p>
          ))
        ) : (
          <p className="muted">Noch keine Nachrichten. Nur ihr beide könnt sie lesen (und wer ins Repo schaut).</p>
        )}
      </div>
      <label className="field">
        <span>Nachricht an {er.name}</span>
        <textarea data-test="nachricht-text" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <Button block disabled={!text.trim()} onClick={senden}>
        <span data-test="nachricht-senden">Senden</span>
      </Button>
    </div>
  );
}

function Geben({ ich, an, zurueck, fertig }: { ich: Charakter; an: Charakter; zurueck: () => void; fertig: (t: string) => void }) {
  const eintraege = inventarEintraege(ich);
  return (
    <div data-test="geben-liste">
      <button className="link-btn" onClick={zurueck}>
        ‹ zurück
      </button>
      <p className="muted">Was gibst du {an.name}? Angelegte Ausrüstung legst du dabei ab.</p>
      <div className="list">
        {eintraege.length ? (
          eintraege.map((e) => (
            <button
              key={e.instanz}
              className="row"
              data-test={`geben-${e.schluessel}`}
              onClick={() => {
                const aktuell = holeStand().daten.charaktere.find((c) => c.id === ich.id) ?? ich;
                charakterSpeichern(verschenken(aktuell, e, an.id, neueId()));
                fertig(`${e.text} an ${an.name} gegeben.`);
                zurueck();
              }}
            >
              <div className="main">
                <div className="title">{e.text}</div>
                {e.item ? <div className="sub">{itemBeschreibung(e.item)}</div> : null}
              </div>
            </button>
          ))
        ) : (
          <p className="muted">Dein Inventar ist leer.</p>
        )}
      </div>
    </div>
  );
}

function SlMenue({
  ziel,
  unter,
  setUnter,
  s,
  belohnen,
  fertig,
  children,
}: {
  ziel: Charakter;
  unter: Unter;
  setUnter: (u: Unter) => void;
  s: boolean;
  belohnen: () => void;
  fertig: (t: string) => void;
  children: ReactNode;
}) {
  const [text, setText] = useState('');
  const von = () => holeStand().geraet.id;

  if (unter === 'fluestern')
    return (
      <div>
        <button className="link-btn" onClick={() => setUnter(null)}>
          ‹ zurück
        </button>
        <label className="field">
          <span>Nur {ziel.name} liest es</span>
          <textarea data-test="fluestern-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <Button
          block
          disabled={!text.trim() || !s}
          onClick={() => {
            spielAendern((x) => (x ? erzaehlen(x, text.trim(), [ziel.id], von(), neueId()) : x));
            fertig(`Geflüstert an ${ziel.name}.`);
          }}
        >
          <span data-test="fluestern-senden">Flüstern</span>
        </Button>
        {!s ? <p className="muted">Flüstern geht, sobald eine Mission läuft.</p> : null}
      </div>
    );
  if (unter === 'ansehen') return <Ansehen c={ziel} zurueck={() => setUnter(null)} />;
  if (unter === 'strafe') return <Strafe ziel={ziel} zurueck={() => setUnter(null)} fertig={fertig} />;
  if (unter === 'slheilen') return <SlHeilen ziel={ziel} zurueck={() => setUnter(null)} fertig={fertig} />;
  if (unter === 'loeschen')
    return (
      <div data-test="loeschen-abfrage">
        <p>
          <b>{ziel.name}</b> wirklich löschen? Der Charakter verschwindet bei allen, mit Level, Inventar und Belohnungen. Das lässt sich in der App nicht rückgängig machen.
        </p>
        <Button
          block
          kind="danger"
          onClick={() => {
            const b = belohnungErstellen({ art: 'loeschung', grund: 'Von der Spielleitung gelöscht' }, neueId(), von());
            belohnungVergeben(ziel.id, b, (neu) => charakterSpeichern({ ...neu, geloescht: true }));
            fertig(`${ziel.name} gelöscht.`);
          }}
        >
          <span data-test="loeschen-ja">Ja, {ziel.name} endgültig löschen</span>
        </Button>
        <Button block kind="secondary" onClick={() => setUnter(null)}>
          Abbrechen
        </Button>
      </div>
    );
  return (
    <>
      <div className="list" data-test="team-menue">
        <button className="row" data-test="menue-fluestern" onClick={() => (setText(''), setUnter('fluestern'))}>
          <div className="main">
            <div className="title">🤫 Flüstern</div>
            <div className="sub">Private Nachricht nur an {ziel.name}</div>
          </div>
        </button>
        <button className="row" data-test={`belohnen-${ziel.id}`} onClick={belohnen}>
          <div className="main">
            <div className="title">🎁 Belohnen</div>
            <div className="sub">EP, Stat-Punkte oder Gegenstand</div>
          </div>
        </button>
        <button className="row" data-test="menue-ansehen" onClick={() => setUnter('ansehen')}>
          <div className="main">
            <div className="title">👁️ Ausrüstung ansehen</div>
            <div className="sub">Angelegtes und Skills</div>
          </div>
        </button>
        <button className="row" data-test="menue-slheilen" onClick={() => setUnter('slheilen')}>
          <div className="main">
            <div className="title">✚ Heilen</div>
            <div className="sub">
              {lebenVon(ziel).leben}/{lebenVon(ziel).max} Leben · auch die ganze Gruppe
            </div>
          </div>
        </button>
        <button className="row" data-test="menue-strafe" onClick={() => setUnter('strafe')}>
          <div className="main">
            <div className="title">⚖️ Bestrafen</div>
            <div className="sub">EP oder Level abziehen, zurücksetzen, Leben oder Stat senken</div>
          </div>
        </button>
        <button className="row" data-test="menue-loeschen" onClick={() => setUnter('loeschen')}>
          <div className="main">
            <div className="title">🗑️ Charakter löschen</div>
            <div className="sub">mit Sicherheitsabfrage</div>
          </div>
        </button>
      </div>
      {children}
    </>
  );
}

/** Was jemand trägt und kann (keine Werte, wie im Team üblich). */
function Ansehen({ c, zurueck }: { c: Charakter; zurueck: () => void }) {
  const an = angelegt(c);
  const skills = [...gelernteSkills(c), ...itemSkills(c)];
  return (
    <div data-test="ansehen">
      <button className="link-btn" onClick={zurueck}>
        ‹ zurück
      </button>
      <div className="list">
        {(Object.keys(SLOT_NAME) as (keyof typeof SLOT_NAME)[]).map((slot) => (
          <div key={slot} className="row">
            <div className="main">
              <div className="title">
                {SLOT_NAME[slot]}: {an[slot]?.name ?? <span className="muted">–</span>}
              </div>
              {an[slot] ? <div className="sub">{itemBeschreibung(an[slot]!)}</div> : null}
            </div>
          </div>
        ))}
      </div>
      <p className="muted klein">Rüstung {ruestungsWert(c)} · Level {stufe(c)}</p>
      <span className="feldname">Skills</span>
      {skills.length ? (
        skills.map((k) => (
          <p key={k.id}>
            <b>{k.name}</b> <small className="muted">{k.beschreibung} {skillWerte(k)}</small>
          </p>
        ))
      ) : (
        <p className="muted">Noch keine Skills.</p>
      )}
    </div>
  );
}

/** Leben jetzt: im laufenden Kampf zählt der Stand auf der Kampfkarte. */
function useLeben() {
  const { stand } = useKampf();
  return (c: Charakter) => {
    const t = stand && !stand.ende ? stand.teilnehmer.find((x) => x.charakterId === c.id) : undefined;
    return t ? { leben: t.leben, max: t.lebenMax } : lebenVon(c);
  };
}

const VOLL = 0;

/** Spielleitung heilt eine Figur oder alle, im Kampf und außerhalb. */
function SlHeilen({ ziel, zurueck, fertig }: { ziel: Charakter; zurueck: () => void; fertig: (t: string) => void }) {
  const { geraet, daten } = useStand();
  const lebenJetzt = useLeben();
  const [menge, setMenge] = useState(5);
  const [alle, setAlle] = useState(0);
  const [grund, setGrund] = useState('');
  const gruppe = sichtbareCharaktere(daten.charaktere, geraet.testmodus).filter(istFertig);
  const heilung = (alle ? gruppe : [ziel])
    .map((c) => {
      const { leben, max } = lebenJetzt(c);
      return { c, plus: menge === VOLL ? max - leben : Math.min(menge, max - leben) };
    })
    .filter((h) => h.plus > 0);

  function anwenden() {
    const g = grund.trim();
    for (const h of heilung) lebenAendern(h.c.id, h.plus, g || 'Heilung');
    const text = heilung.map((h) => `${h.c.name}: +${h.plus} Leben`).join(' · ');
    spielAendern((s) => (s ? erzaehlen(s, `✚ ${text}${g ? ` – ${g}` : ''}`, [], geraet.id, neueId(), new Date(), 'belohnung') : s));
    fertig(text);
  }

  return (
    <div data-test="sl-heilen">
      <button className="link-btn" onClick={zurueck}>
        ‹ zurück
      </button>
      <ChipAuswahl<number> optionen={[...[1, 3, 5, 10].map((v) => ({ value: v, label: `+${v} ❤️` })), { value: VOLL, label: 'voll heilen' }]} wert={menge} onChange={setMenge} />
      <ChipAuswahl<number>
        optionen={[
          { value: 0, label: `nur ${ziel.name}` },
          { value: 1, label: 'ganze Gruppe' },
        ]}
        wert={alle}
        onChange={setAlle}
      />
      <label className="field">
        <span>Grund (optional)</span>
        <input value={grund} onChange={(e) => setGrund(e.target.value)} placeholder="z. B. Rast am Feuer" />
      </label>
      <p className="muted" data-test="heil-vorschau">
        {heilung.length ? heilung.map((h) => `${h.c.name} +${h.plus}`).join(' · ') : 'Niemand ist verletzt.'}
      </p>
      <Button block disabled={!heilung.length} onClick={anwenden}>
        <span data-test="sl-heilen-anwenden">✚ Heilen</span>
      </Button>
    </div>
  );
}

type StrafArt = 'ep' | 'level' | 'reset' | 'leben' | 'stat';

function Strafe({ ziel, zurueck, fertig }: { ziel: Charakter; zurueck: () => void; fertig: (t: string) => void }) {
  const [art, setArt] = useState<StrafArt>('ep');
  const [wert, setWert] = useState(25);
  const [stat, setStat] = useState<StatId>('staerke');
  const [grund, setGrund] = useState('');
  const [fehler, setFehler] = useState('');
  const lv = stufe(ziel);

  function eingabe(): BelohnungEingabe | null {
    const g = grund.trim() || undefined;
    if (art === 'ep') return { art: 'ep', wert: -wert, grund: g ?? 'Strafe' };
    if (art === 'level') return levelAbzug(ziel, 1, g);
    if (art === 'reset') return levelAbzug(ziel, lv, g);
    if (art === 'leben') return { art: 'leben', wert: -wert, grund: g ?? 'Strafe' };
    return { art: 'stat', stat, wert: -1, dauer: 'dauerhaft', grund: g ?? 'Strafe' };
  }

  function anwenden() {
    const e = eingabe();
    if (!e) {
      setFehler(`${ziel.name} ist schon auf Level 1.`);
      return;
    }
    const von = holeStand().geraet.id;
    const b = belohnungErstellen(e, neueId(), von);
    if (e.art === 'leben') lebenAendern(ziel.id, e.wert, e.grund ?? 'Strafe');
    else belohnungVergeben(ziel.id, b, (neu) => charakterSpeichern(neu));
    const zeile = `⚖️ ${ziel.name}: ${art === 'level' ? `Level ${lv} → ${lv - 1}` : art === 'reset' ? 'zurück auf Level 1' : belohnungText(b, ziel)}${grund.trim() ? ` – ${grund.trim()}` : ''}`;
    spielAendern((s) => (s ? erzaehlen(s, zeile, [ziel.id], von, neueId(), new Date(), 'belohnung') : s));
    fertig(zeile.slice(3));
  }

  return (
    <div data-test="strafe">
      <button className="link-btn" onClick={zurueck}>
        ‹ zurück
      </button>
      <ChipAuswahl<StrafArt>
        optionen={[
          { value: 'ep', label: '⭐ EP abziehen' },
          { value: 'level', label: '⬇️ 1 Level abziehen' },
          { value: 'reset', label: '↺ auf Level 1' },
          { value: 'leben', label: '❤️ Leben abziehen' },
          { value: 'stat', label: '💪 Stat −1' },
        ]}
        wert={art}
        onChange={(a) => (setArt(a), setWert(a === 'leben' ? 3 : 25), setFehler(''))}
      />
      {art === 'ep' ? <ChipAuswahl<number> optionen={[10, 25, 50, 100].map((v) => ({ value: v, label: `−${v}` }))} wert={wert} onChange={setWert} /> : null}
      {art === 'leben' ? <ChipAuswahl<number> optionen={[1, 3, 5, 10].map((v) => ({ value: v, label: `−${v}` }))} wert={wert} onChange={setWert} /> : null}
      {art === 'stat' ? <ChipAuswahl<StatId> optionen={STATS.map((x) => ({ value: x.id, label: x.name }))} wert={stat} onChange={setStat} /> : null}
      <p className="muted">
        {art === 'level' || art === 'reset'
          ? `${ziel.name} ist Level ${lv}. Die EP werden abgezogen; zu viele Skills und Skillpunkte nimmt sein Handy danach zurück.`
          : art === 'stat'
            ? 'Dauerhaft, bis du es mit einer Belohnung wieder ausgleichst.'
            : 'Nur der Spieler sieht die Strafe (im Verlauf und unter vier Augen).'}
      </p>
      <label className="field">
        <span>Grund (optional)</span>
        <input value={grund} onChange={(e) => setGrund(e.target.value)} placeholder="z. B. hat den Prinzen bestohlen" />
      </label>
      {fehler ? <p className="fehlertext">{fehler}</p> : null}
      <Button block kind="danger" onClick={anwenden}>
        <span data-test="strafe-anwenden">Bestrafen</span>
      </Button>
    </div>
  );
}

const PRIVAT_SYMBOL = { wunsch: '✋', antwort: '↳', gefluestert: '🤫', probe: '🎲' } as const;

/** „Unter vier Augen“: Wünsche, Antworten, Geflüstertes und Proben zwischen Spielleitung und diesem Mitglied. */
function Privat({ eintraege, name, istSL, offen }: { eintraege: ReturnType<typeof privatVerlauf>; name: string; istSL: boolean; offen?: boolean }) {
  if (!eintraege.length) return null;
  return (
    <details className="privat" data-test="privat" open={offen}>
      <summary>
        🤫 {istSL ? `Unter vier Augen mit ${name}` : 'Zwischen dir und der Spielleitung'} ({eintraege.length})
      </summary>
      {eintraege.slice(0, 15).map((e, i) => (
        <p key={i}>
          <small className="muted">{uhrzeit(e.zeit)} </small>
          {PRIVAT_SYMBOL[e.art]} {e.text}
        </p>
      ))}
    </details>
  );
}
