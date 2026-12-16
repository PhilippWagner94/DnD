import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Portraet } from '../../components/Portraet';
import { Balken, Button, Card, Chip, Page, Section } from '../../components/ui';
import { WerteTabelle } from '../../components/WerteTabelle';
import { ELEMENTE, STATS } from '../../data/balance';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { darfSteuern, steuertFremd } from '../../lib/rolle';
import type { Charakter, EffektDauer } from '../../lib/typen';
import { abgeleitet, gesamtWerte, istFertig, levelAusEp, punkteUebrig, schnellanlage } from '../../lib/werte';
import { charakterSpeichern, setzeGeraet, useStand } from '../../store/store';
import { Charakterwahl } from '../charakter/Charakterwahl';

const DAUER: Record<EffektDauer | 'dauerhaft', string> = {
  naechsterKampf: 'bis nach dem nächsten Kampf',
  rast: 'bis zur nächsten Rast',
  mission: 'bis Missionsende',
  dauerhaft: 'dauerhaft',
};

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
  const lv = levelAusEp(c.ep);
  const leben = Math.min(c.leben ?? abg.leben, abg.leben);
  const uebrig = punkteUebrig(c);
  const steuerbar = darfSteuern(geraet, c);
  const effekte = (c.effekte ?? []).filter((e) => !e.abgelaufen);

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
              <Chip>Level {c.level}</Chip> {c.istTest ? <Chip kind="gray">Test</Chip> : null}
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
      </Card>

      <Section
        title="Werte"
        aktion={
          steuerbar && uebrig > 0 ? (
            <button className="link" onClick={() => setVerteilen(!verteilen)}>
              {verteilen ? 'Fertig' : `${uebrig} Punkte verteilen`}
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
                {e.wert} {STATS.find((s) => s.id === e.stat)?.name} – {DAUER[e.dauer]}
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

      <Section title="Inventar" />
      <Card kind="soft">
        {c.inventar?.length ? c.inventar.map((i) => <p key={i}>{i}</p>) : <p className="muted">Noch leer. Waffen und Gegenstände kommen in Phase 6.</p>}
      </Card>

      {c.belohnungen?.length ? (
        <>
          <Section title="Belohnungen" />
          <Card>
            {[...c.belohnungen]
              .sort((a, b) => b.zeit.localeCompare(a.zeit))
              .map((b) => (
                <p key={b.id}>
                  {beschreibeBelohnung(b)}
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

function beschreibeBelohnung(b: NonNullable<Charakter['belohnungen']>[number]): string {
  if (b.art === 'ep') return `+${b.wert ?? 0} EP`;
  if (b.art === 'stat') return `${(b.wert ?? 0) > 0 ? '+' : ''}${b.wert ?? 0} ${STATS.find((s) => s.id === b.stat)?.name ?? ''} (${DAUER[b.dauer ?? 'dauerhaft']})`;
  return `🎁 ${b.gegenstand ?? 'Gegenstand'}`;
}
