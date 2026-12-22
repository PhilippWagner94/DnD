import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Portraet } from '../../components/Portraet';
import { Balken, Button, Card, Chip, Page, Section } from '../../components/ui';
import { WerteTabelle } from '../../components/WerteTabelle';
import { ELEMENTE, STATS } from '../../data/balance';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { geltendeBelohnungen } from '../../lib/neustart';
import { darfSteuern, steuertFremd } from '../../lib/rolle';
import { belohnungText, DAUER_TEXT } from '../../lib/belohnung';
import { abgeleitet, aktiveEffekte, gesamtEp, gesamtWerte, istFertig, levelAusEp, manaRechnung, punkteUebrig, schnellanlage, stufe } from '../../lib/werte';
import { charakterSpeichern, setzeGeraet, useStand } from '../../store/store';
import { Charakterwahl } from '../charakter/Charakterwahl';
import { AusruestungBereich } from './AusruestungBereich';

/** Charakter-Tab: Charakterblatt der aktiven Figur, sonst Auswahl alter/neuer Charakter. */
export default function CharakterPage() {
  const { geraet, daten } = useStand();
  const [verteilen, setVerteilen] = useState(false);
  const id = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const c = daten.charaktere.find((x) => x.id === id && !x.geloescht);

  if (!c) {
    return (
      <Page title="Charakter">
        <Charakterwahl />
      </Page>
    );
  }

  if (!istFertig(c)) {
    return (
      <Page title={c.name || 'Charakter'}>
        <Card>
          <b>{c.name}</b> ist noch nicht fertig erstellt.
          {steuertFremd(geraet) ? <p className="muted">gesteuert von Spielleitung</p> : null}
          <Link className="btn block" to={`/charakter/erstellen/${c.id}`}>
            Erstellen
          </Link>
          {c.istTest ? (
            <Button kind="secondary" block onClick={() => charakterSpeichern(schnellanlage(c))}>
              🎲 Schnellanlage (zufällig)
            </Button>
          ) : null}
        </Card>
      </Page>
    );
  }

  const volk = volkNachId(c.volk)!;
  const klasse = klasseNachId(c.klasse)!;
  const werte = gesamtWerte(c);
  const abg = abgeleitet(c, werte);
  const lv = levelAusEp(gesamtEp(c));
  const leben = Math.min(c.leben ?? abg.leben, abg.leben);
  const uebrig = punkteUebrig(c);
  const steuerbar = darfSteuern(geraet, c);
  const effekte = aktiveEffekte(c);

  return (
    <Page title={c.name}>
      <Card>
        <div className="blatt-kopf" data-test="charakterblatt">
          <Portraet c={c} groesse={92} />
          <div>
            <h2>{c.name}</h2>
            <p className="muted">
              {volk.name} · {klasse.name} <span className="farbpunkt klein" style={{ background: klasse.farbe }} />
            </p>
            <p>
              <Chip>Level {stufe(c)}</Chip> {c.istTest ? <Chip kind="gray">Test</Chip> : null}
            </p>
            {steuertFremd(geraet) ? <p className="muted">gesteuert von Spielleitung</p> : null}
          </div>
        </div>
        <div className="leiste">
          <span>EP</span>
          <Balken wert={lv.imLevel} max={lv.bisNaechstes} />
          <small>
            {lv.imLevel}/{lv.bisNaechstes}
          </small>
        </div>
        <div className="leiste leben">
          <span>❤️</span>
          <Balken wert={leben} max={abg.leben} />
          <small>
            {leben}/{abg.leben}
          </small>
        </div>
        <div className="abgeleitet">
          {abg.mana ? <span>✨ Mana {abg.mana}</span> : null}
          <span>👣 Bewegung {abg.bewegung}</span>
        </div>
        <details className="klein-details" data-test="mana-erklaerung">
          <summary>{abg.mana ? 'Wie funktioniert Mana?' : 'Kein Mana?'}</summary>
          {abg.mana ? (
            <p className="muted klein">
              Dein Mana: {manaRechnung(c, werte)} = <b>{abg.mana}</b>. {klasse.manaStat ? 'Es zählt Charisma' : 'Es zählt der höhere Wert aus Intelligenz und Glauben'}, auch mit Boni durch Gegenstände,
              Skills und Effekte. Skills verbrauchen Mana; zu jedem Kampf startest du wieder mit vollem Mana.
            </p>
          ) : (
            <p className="muted klein">
              {klasse.name} braucht kein Mana: Jeder aktive Skill geht einmal pro Kampf. Mana haben Magier, Heiler, Barde und Beschwörer.
            </p>
          )}
        </details>
      </Card>

      <Section
        title="Werte"
        aktion={
          steuerbar && (uebrig > 0 || stufe(c) === 1) ? (
            <button className="link" onClick={() => setVerteilen(!verteilen)}>
              {verteilen ? 'Fertig' : uebrig > 0 ? `${uebrig} Punkte verteilen` : 'Punkte ändern'}
            </button>
          ) : undefined
        }
      />
      <Card>
        <WerteTabelle c={c} onChange={verteilen ? (neu) => charakterSpeichern(neu) : undefined} />
      </Card>

      {effekte.length ? (
        <>
          <Section title="Aktive Effekte" />
          <Card>
            {effekte.map((e) => (
              <p key={e.id}>
                {e.wert > 0 ? '+' : ''}
                {e.wert} {STATS.find((s) => s.id === e.stat)?.name} – {DAUER_TEXT[e.dauer]}
                {e.grund ? <span className="muted"> ({e.grund})</span> : null}
              </p>
            ))}
          </Card>
        </>
      ) : null}

      <Section title="Volk und Klasse" />
      <Card>
        <p>
          <b>{volk.name}:</b> {volk.besonderheit}
        </p>
        {volk.resistenzen.length ? <p className="muted">Resistent gegen {volk.resistenzen.map((e) => ELEMENTE[e]).join(', ')}</p> : null}
        {volk.schwaechen.length ? <p className="muted">Schwach gegen {volk.schwaechen.map((e) => ELEMENTE[e]).join(', ')}</p> : null}
        <p>
          <b>{klasse.name}:</b> {klasse.rolle}
        </p>
        <p className="muted">Waffen: {klasse.waffen}</p>
      </Card>

      <AusruestungBereich c={c} steuerbar={steuerbar} />
      {steuerbar ? (
        <>
          <Section title="Würfeln im Kampf" />
          <Card>
            <div className="chips" data-test="wuerfeln-einstellung">
              {(
                [
                  ['schnell', '⚡ Schnell (automatisch)'],
                  ['manuell', '🎲 Selbst würfeln'],
                ] as const
              ).map(([wert, text]) => (
                <button
                  key={wert}
                  className={`chip-btn ${(c.wuerfeln ?? 'schnell') === wert ? 'on' : ''}`}
                  data-test={`wuerfeln-${wert}`}
                  onClick={() => charakterSpeichern({ ...c, wuerfeln: wert })}
                >
                  {text}
                </button>
              ))}
            </div>
            <p className="muted klein">
              {(c.wuerfeln ?? 'schnell') === 'schnell'
                ? 'Ziel antippen genügt: Würfel und Schaden werden sofort ausgeführt.'
                : 'Nach dem Antippen des Ziels würfelst du selbst – erst den W20, bei Treffer den Schaden.'}
            </p>
          </Card>
        </>
      ) : null}

      {geltendeBelohnungen(c).length ? (
        <>
          <Section title="Belohnungen" />
          <Card>
            {[...geltendeBelohnungen(c)]
              .sort((a, b) => b.zeit.localeCompare(a.zeit))
              .map((b) => (
                <p key={b.id}>
                  {belohnungText(b, c)}
                  {b.grund ? <span className="muted"> – {b.grund}</span> : null}
                </p>
              ))}
          </Card>
        </>
      ) : null}

      {geraet.rolle === 'spieler' ? (
        <Button kind="secondary" block onClick={() => setzeGeraet((g) => ({ ...g, spielerId: undefined, aktiveRolle: { art: 'spieler' } }))}>
          Charakter wechseln
        </Button>
      ) : null}
    </Page>
  );
}

