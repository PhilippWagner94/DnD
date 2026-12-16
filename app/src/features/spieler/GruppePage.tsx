import { Portraet } from '../../components/Portraet';
import { useState } from 'react';
import { Balken, Button, Chip, Empty, Page, useToast } from '../../components/ui';
import { BelohnenSheet, type BelohnenVorgabe } from '../spiel/BelohnenSheet';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { sichtbareCharaktere } from '../../lib/rolle';
import { abgeleitet, gesamtWerte, istFertig, stufe } from '../../lib/werte';
import { useStand } from '../../store/store';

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
  return (
    <Page title="Gruppe">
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
