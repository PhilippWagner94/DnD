import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Figur } from '../../components/Figur';
import { Portraet } from '../../components/Portraet';
import { Button, Card, ChipAuswahl, Page, TextField } from '../../components/ui';
import { WerteTabelle } from '../../components/WerteTabelle';
import { STATS, ELEMENTE } from '../../data/balance';
import { bildUrl, figurDatei } from '../../data/bilder';
import { KLASSEN, klasseNachId } from '../../data/klassen';
import { skillWerte, startSkill } from '../../data/skills';
import { VOELKER, volkNachId } from '../../data/voelker';
import type { Charakter, Geschlecht, StatId } from '../../lib/typen';
import { abgeleitet, erstellungFehlt, gesamtWerte, punkteKappen, punkteUebrig } from '../../lib/werte';
import { charakterSpeichern, holeCharakter, neueId, setzeGeraet, useStand } from '../../store/store';

const SCHRITTE = ['Volk', 'Geschlecht', 'Klasse', 'Werte', 'Name'] as const;

function statName(id: StatId) {
  return STATS.find((s) => s.id === id)!.name;
}
function boniText(boni: Partial<Record<StatId, number>>, frei?: number) {
  const teile = Object.entries(boni).map(([s, w]) => `${w! > 0 ? '+' : ''}${w} ${statName(s as StatId)}`);
  if (frei) teile.push(`+${frei} frei`);
  return teile.join(', ');
}

/** Charaktererstellung: Volk → Geschlecht → Klasse → Skillpunkte → Name → fertig (KONZEPT Abschnitt 3). */
export default function ErstellungPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { geraet } = useStand();
  const [c, setC] = useState<Charakter>(() => {
    const vorhanden = holeCharakter(id);
    if (vorhanden) return { ...vorhanden, punkte: vorhanden.punkte ?? {} };
    return { id: neueId(), geaendert: '', geaendertVon: geraet.id, name: '', istTest: false, besitzer: geraet.id, level: 1, ep: 0, missionen: [], punkte: {} };
  });
  const [schritt, setSchritt] = useState(0);
  const aendern = (teil: Partial<Charakter>) => setC((alt) => punkteKappen({ ...alt, ...teil }));
  const weiter = () => setSchritt((s) => Math.min(SCHRITTE.length - 1, s + 1));
  const volk = volkNachId(c.volk);
  const werte = gesamtWerte(c);
  const abg = abgeleitet(c, werte);
  const fehlt = erstellungFehlt(c);

  function fertig() {
    const gespeichert = charakterSpeichern({ ...c, name: c.name.trim(), leben: undefined });
    if (geraet.rolle === 'spieler') setzeGeraet((g) => ({ ...g, spielerId: gespeichert.id, aktiveRolle: { art: 'spieler', id: gespeichert.id } }));
    nav('/charakter');
  }

  return (
    <Page
      title={`Neuer Charakter · ${schritt + 1}/${SCHRITTE.length}`}
      zurueck={schritt === 0 ? '/charakter' : undefined}
      aktion={
        schritt > 0 ? (
          <button onClick={() => setSchritt(schritt - 1)} aria-label="Schritt zurück">
            ‹ {SCHRITTE[schritt - 1]}
          </button>
        ) : undefined
      }
    >
      <div className="schritte">
        {SCHRITTE.map((s, i) => (
          <button key={s} className={i === schritt ? 'on' : i < schritt ? 'fertig' : ''} disabled={i > schritt && fehlt.includes(SCHRITTE[i - 1])} onClick={() => setSchritt(i)}>
            {s}
          </button>
        ))}
      </div>

      {schritt === 0 ? (
        <div className="auswahl-gitter" data-test="voelker">
          {VOELKER.map((v) => (
            <button
              key={v.id}
              data-test={`volk-${v.id}`}
              className={`auswahl ${c.volk === v.id ? 'on' : ''}`}
              onClick={() => {
                aendern({ volk: v.id, freierBonus: v.freierBonus ? c.freierBonus : undefined });
                weiter();
              }}
            >
              <Figur datei={figurDatei(v.id, c.geschlecht ?? 'w')} groesse={72} />
              <b>{v.name}</b>
              <small>{boniText(v.boni, v.freierBonus)}</small>
            </button>
          ))}
        </div>
      ) : null}

      {schritt === 1 && c.volk ? (
        <div className="auswahl-gitter">
          {(['w', 'm'] as Geschlecht[]).map((g) => (
            <button
              key={g}
              data-test={`geschlecht-${g}`}
              className={`auswahl gross ${c.geschlecht === g ? 'on' : ''}`}
              onClick={() => {
                aendern({ geschlecht: g });
                weiter();
              }}
            >
              <img className="ganzkoerper" src={bildUrl(figurDatei(c.volk!, g), 'gross')} alt="" />
              <b>{g === 'w' ? 'weiblich' : 'männlich'}</b>
            </button>
          ))}
        </div>
      ) : null}

      {schritt === 2 ? (
        <div className="klassen" data-test="klassen">
          {KLASSEN.map((k) => (
            <button
              key={k.id}
              data-test={`klasse-${k.id}`}
              className={`klasse ${c.klasse === k.id ? 'on' : ''}`}
              onClick={() => {
                aendern({ klasse: k.id });
                weiter();
              }}
            >
              <span className="farbpunkt" style={{ background: k.farbe }} />
              <span>
                <b>{k.name}</b>
                <small>{k.rolle}</small>
                <small>
                  {boniText(k.boni)} · {k.waffen}
                </small>
                <small>
                  ⭐ {startSkill(k.id)!.name}: {startSkill(k.id)!.beschreibung}
                </small>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {schritt === 3 ? (
        <>
          {volk?.freierBonus ? (
            <Card>
              <b>Freier Bonus ({volk.name}): +{volk.freierBonus} auf</b>
              <ChipAuswahl<StatId | ''>
                optionen={STATS.map((s) => ({ value: s.id, label: s.name }))}
                wert={c.freierBonus ?? ''}
                onChange={(s) => aendern({ freierBonus: s || undefined })}
              />
            </Card>
          ) : null}
          <Card>
            <div className="punkte-kopf">
              <b>Skillpunkte verteilen</b>
              <span className="chip" data-test="punkte-uebrig">
                {punkteUebrig(c)} übrig
              </span>
            </div>
            <p className="muted">Höchstens 8 pro Wert. Übrige Punkte kannst du später verteilen.</p>
            <WerteTabelle c={c} onChange={setC} />
          </Card>
          <div className="abgeleitet">
            <span>❤️ Leben {abg.leben}</span>
            {abg.mana ? <span>✨ Mana {abg.mana}</span> : null}
            <span>👣 Bewegung {abg.bewegung}</span>
          </div>
          {startSkill(c.klasse) ? (
            <p className="muted klein">
              ⭐ Start-Skill {startSkill(c.klasse)!.name}: {skillWerte(startSkill(c.klasse)!)}
            </p>
          ) : null}
          <Button block disabled={!!volk?.freierBonus && !c.freierBonus} onClick={weiter}>
            Weiter zum Namen
          </Button>
        </>
      ) : null}

      {schritt === 4 ? (
        <>
          <Card>
            <div className="zusammenfassung">
              <Portraet c={c} groesse={84} />
              <div>
                <TextField label="Name" value={c.name} onChange={(name) => setC({ ...c, name })} placeholder="z. B. Gröndal" />
              </div>
            </div>
            <p className="muted">
              {volk?.name} · {c.geschlecht === 'm' ? 'männlich' : 'weiblich'} · {klasseNachId(c.klasse)?.name} · Level {c.level}
            </p>
            {volk ? (
              <p className="muted">
                {volk.besonderheit}
                {volk.resistenzen.length ? ` Resistent: ${volk.resistenzen.map((e) => ELEMENTE[e]).join(', ')}.` : ''}
                {volk.schwaechen.length ? ` Schwach: ${volk.schwaechen.map((e) => ELEMENTE[e]).join(', ')}.` : ''}
              </p>
            ) : null}
          </Card>
          {fehlt.length ? <p className="fehlertext">Es fehlt noch: {fehlt.join(', ')}</p> : null}
          <Button block disabled={fehlt.length > 0} onClick={fertig}>
            <span data-test="fertig">Charakter erstellen</span>
          </Button>
        </>
      ) : null}
    </Page>
  );
}
