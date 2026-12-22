import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Figur } from '../../components/Figur';
import { Button, Card, Chip, Empty, Page, Section, useToast } from '../../components/ui';
import { GEGNER } from '../../data/bilder';
import { missionName, missionNachId, szenenReihenfolge } from '../../data/missionen';
import { SZENEN_TYPEN } from '../../data/missionen/typen';
import { setzeGeraet, useStand } from '../../store/store';
import { missionFuerAlle, useSync } from '../../store/sync';

/** Mission ansehen. Die Spielleitung sieht den Szenenbaum und wählt die Mission für alle. */
export default function MissionPage() {
  const { id } = useParams();
  const { geraet, token } = useStand();
  const sync = useSync();
  const [toast, zeige] = useToast();
  const [laeuft, setLaeuft] = useState(false);
  const m = missionNachId(id);
  if (!m) {
    return (
      <Page title="Mission" zurueck="/">
        <Empty>Diese Mission gibt es nicht.</Empty>
      </Page>
    );
  }
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const gewaehltId = sync.tisch?.missionId ?? (!token ? geraet.missionId : undefined);
  const istGewaehlt = gewaehltId === m.id;

  async function waehlen(ziel: string | undefined) {
    setLaeuft(true);
    setzeGeraet((g) => ({ ...g, missionId: ziel }));
    try {
      const ok = await missionFuerAlle(ziel);
      zeige(ok ? (ziel ? `${m!.titel} ist für alle gewählt.` : 'Auswahl aufgehoben.') : 'Ein anderes Gerät ist Spielleitung. Erst unter „Leitung“ übernehmen.');
    } catch {
      zeige('Konnte nicht synchronisieren. Lokal gemerkt.');
    } finally {
      setLaeuft(false);
    }
  }

  const szenen = szenenReihenfolge(m);

  return (
    <Page title={missionName(m)} zurueck="/">
      <Card>
        <div className="eyebrow">{m.untertitel}</div>
        <h2 className="missionstitel">{m.titel}</h2>
        <p>{m.beschreibung}</p>
        <p className="muted">
          {m.spieler.min}–{m.spieler.max} Spieler · {m.szenen.length} Szenen
        </p>
        {istSL ? (
          istGewaehlt ? (
            <>
              <p data-test="mission-gewaehlt">
                <Chip>Für alle gewählt</Chip>
              </p>
              <Button kind="secondary" block disabled={laeuft} onClick={() => waehlen(undefined)}>
                Auswahl aufheben
              </Button>
            </>
          ) : (
            <Button block disabled={laeuft} onClick={() => waehlen(m.id)}>
              <span data-test="mission-waehlen">Diese Mission für alle wählen</span>
            </Button>
          )
        ) : istGewaehlt ? (
          <p className="muted">Die Spielleitung hat diese Mission gewählt. Weiter geht es auf der Karte.</p>
        ) : (
          <p className="muted">Die Spielleitung wählt die Mission.</p>
        )}
      </Card>

      {istSL ? (
        <>
          <Section title="Szenen (nur Spielleitung)" />
          <div className="szenen">
            {szenen.map((s, i) => (
              <details key={s.id} className="szene">
                <summary>
                  <span className="nr">{i + 1}</span>
                  <span className="typ" title={SZENEN_TYPEN[s.typ].name}>
                    {SZENEN_TYPEN[s.typ].symbol}
                  </span>
                  <span className="titel">{s.titel}</span>
                  {s.gegner?.map((g) => (
                    <Figur key={g.gegner} datei={GEGNER[g.gegner].datei} ohneBild={GEGNER[g.gegner].ohneBild} groesse={28} titel={`${g.anzahl}× ${GEGNER[g.gegner].name}`} />
                  ))}
                </summary>
                <p className="vorlesen">{s.vorlesetext}</p>
                {s.wenn?.map((w) => (
                  <p key={w.merker + w.text} className="muted">
                    🔗 {w.text}
                  </p>
                ))}
                {s.entscheidungen?.map((e) => (
                  <div key={e.id}>
                    <b>⚖️ {e.frage}</b>
                    <ul>
                      {e.optionen.map((o) => (
                        <li key={o.merker}>
                          {o.text} <small className="muted">{o.vorschau}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {s.wahl ? (
                  <ul>
                    {s.wahl.map((w) => (
                      <li key={w.ziel}>
                        Wahl: {w.text} {w.vorschau ? <small className="muted">{w.vorschau}</small> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {s.gegner ? (
                  <ul>
                    {s.gegner.map((g) => (
                      <li key={g.gegner}>
                        {g.anzahl}× {GEGNER[g.gegner].name}
                        {g.hinweis ? ` – ${g.hinweis}` : ''}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {s.proben?.map((p) => (
                  <p key={p.wofuer} className="probe">
                    🎲 {p.wofuer}: {p.stat} {p.schwierigkeit}+
                  </p>
                ))}
                {s.regeln?.map((r) => (
                  <p key={r} className="muted">
                    • {r}
                  </p>
                ))}
                {s.belohnung ? (
                  <p className="belohnung">
                    🏆 {[s.belohnung.ep ? `${s.belohnung.ep} EP` : '', ...(s.belohnung.gegenstaende ?? [])].filter(Boolean).join(' · ')}
                  </p>
                ) : null}
                {s.geheim ? <p className="geheim">🔒 {s.geheim}</p> : null}
              </details>
            ))}
          </div>
        </>
      ) : null}
      {toast}
    </Page>
  );
}
