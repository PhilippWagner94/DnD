import { Card, Chip, Empty, List, Page, Row } from '../../components/ui';
import { sichtbareCharaktere } from '../../lib/rolle';
import { useStand } from '../../store/store';

/** Gruppen-Tab (Inhalt ab Phase 2). Zeigt schon die vorhandenen Figuren, Testcharaktere nur im Testmodus. */
export default function GruppePage() {
  const { geraet, daten } = useStand();
  const liste = sichtbareCharaktere(daten.charaktere, geraet.testmodus);
  return (
    <Page title="Gruppe">
      {liste.length ? (
        <List>
          {liste.map((c) => (
            <Row key={c.id} title={<>{c.name} {c.istTest ? <Chip kind="gray">Test</Chip> : null}</>} sub={`Level ${c.level}`} />
          ))}
        </List>
      ) : (
        <Empty>Noch keine Charaktere.</Empty>
      )}
      <Card kind="soft">
        <p className="muted">Porträts, Volk, Klasse und Lebenspunkte der Mitspieler kommen in Phase 2.</p>
      </Card>
    </Page>
  );
}
