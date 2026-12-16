import { Portraet } from '../../components/Portraet';
import { Balken, Chip, Empty, Page } from '../../components/ui';
import { klasseNachId } from '../../data/klassen';
import { volkNachId } from '../../data/voelker';
import { sichtbareCharaktere } from '../../lib/rolle';
import { abgeleitet, gesamtWerte, istFertig } from '../../lib/werte';
import { useStand } from '../../store/store';

/** Gruppen-Tab: grobe Infos zu allen (Name, Bild, Volk, Klasse, Level, Leben), keine Werte (KONZEPT Abschnitt 4). */
export default function GruppePage() {
  const { geraet, daten } = useStand();
  const liste = sichtbareCharaktere(daten.charaktere, geraet.testmodus)
    .filter(istFertig)
    .sort((a, b) => Number(a.istTest) - Number(b.istTest) || a.name.localeCompare(b.name, 'de'));
  const meinId = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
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
                    {volkNachId(c.volk)?.name} · {klasseNachId(c.klasse)?.name} · Level {c.level}
                  </small>
                  <div className="leiste leben">
                    <Balken wert={leben} max={max} />
                    <small>
                      {leben}/{max}
                    </small>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty>Noch keine fertigen Charaktere. Sobald Mitspieler ihren Charakter anlegen, erscheinen sie hier.</Empty>
      )}
    </Page>
  );
}
