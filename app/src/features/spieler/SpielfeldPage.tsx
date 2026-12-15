import { Card, Page } from '../../components/ui';

/** Spielfeld-Tab (Erkundung ab Phase 4, Kampf ab Phase 5). */
export default function SpielfeldPage() {
  return (
    <Page title="Spielfeld">
      <Card kind="soft">
        <p className="muted">Hier entstehen Erkundung, Würfel und Kampfkarte (Phasen 3 bis 5).</p>
      </Card>
    </Page>
  );
}
