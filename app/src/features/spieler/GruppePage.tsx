import { Portraet } from '../../components/Portraet';
import { useState } from 'react';
import { Balken, Button, Chip, Empty, Page, useToast } from '../../components/ui';
import { BelohnenSheet, type BelohnenVorgabe } from '../spiel/BelohnenSheet';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { sichtbareCharaktere } from '../../lib/rolle';
import { abgeleitet, gesamtWerte, istFertig, stufe } from '../../lib/werte';
import { useStand } from '../../store/store';
import { privatVerlauf } from '../../lib/hinweise';
import { useSpiel } from '../../store/spiel';
import { uhrzeit, useAktuelleMission } from '../spiel/gemeinsam';

/** Gruppen-Tab: grobe Infos zu allen (Name, Bild, Volk, Klasse, Level, Leben), keine Werte (KONZEPT Abschnitt 4). */
export default function GruppePage() {
  const { geraet, daten } = useStand();
  const liste = sichtbareCharaktere(daten.charaktere, geraet.testmodus)
    .filter(istFertig)
    .sort((a, b) => Number(a.istTest) - Number(b.istTest) || a.name.localeCompare(b.name, 'de'));
  const meinId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  const [belohnen, setBelohnen] = useState<BelohnenVorgabe | null>(null);
  const [toast, zeige] = useToast();
  const m = useAktuelleMission();
  const { spielstand, wuensche } = useSpiel();
  const s = m && spielstand?.missionId === m.id ? spielstand : null;
  return (
    <Page title="Team">
      {liste.length ? (
        <div className="gruppe" data-test="gruppe">
          {liste.map((c) => {
            const max = abgeleitet(c, gesamtWerte(c)).leben;
            const leben = Math.min(c.leben ?? max, max);
            return (
              <div key={c.id} className={`mitglied ${c.id === meinId ? 'ich' : ''}`}>
                <Portraet c={c} groesse={56} />
                <div className="info">
                  <b>
                    {c.name} {c.id === meinId ? <Chip>du</Chip> : null} {c.istTest ? <Chip kind="gray">Test</Chip> : null}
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
                {istSL || c.id === meinId ? <Privat eintraege={privatVerlauf(s, c.id, wuensche)} name={c.name} istSL={istSL} /> : null}
                {istSL ? (
                  <button className="icon-btn" data-test={`belohnen-${c.id}`} aria-label={`${c.name} belohnen`} onClick={() => setBelohnen({ an: [c.id] })}>
                    🎁
                  </button>
                ) : null}
              </div>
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
      <BelohnenSheet offen={!!belohnen} vorgabe={belohnen ?? undefined} onClose={() => setBelohnen(null)} fertig={zeige} />
      {toast}
    </Page>
  );
}

const PRIVAT_SYMBOL = { wunsch: '✋', antwort: '↳', gefluestert: '🤫', probe: '🎲' } as const;

/** „Unter vier Augen“: Wünsche, Antworten, Geflüstertes und Proben zwischen Spielleitung und diesem Mitglied. */
function Privat({ eintraege, name, istSL }: { eintraege: ReturnType<typeof privatVerlauf>; name: string; istSL: boolean }) {
  if (!eintraege.length) return null;
  return (
    <details className="privat" data-test="privat">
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
