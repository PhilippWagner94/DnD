import { Card, Page } from '../../components/ui';
import { rollenName, steuertFremd } from '../../lib/rolle';
import { useStand } from '../../store/store';

/** Charakter-Tab (Inhalt ab Phase 2). */
export default function CharakterPage() {
  const { geraet, daten } = useStand();
  return (
    <Page title="Charakter">
      <Card kind="soft">
        <b>{rollenName(geraet, daten.charaktere)}</b>
        {steuertFremd(geraet) ? <p className="muted">gesteuert von Spielleitung (Testmodus)</p> : null}
        <p className="muted">Charakterblatt, Werte, Inventar und Charaktererstellung kommen in Phase 2.</p>
      </Card>
    </Page>
  );
}
