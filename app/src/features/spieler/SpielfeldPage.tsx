import { Card, Page } from '../../components/ui';
import { WuerfelBereich } from '../wuerfel/WuerfelBereich';
import { useStand } from '../../store/store';

/** Spielfeld-Tab: Würfel (Phase 3). Erkundung folgt in Phase 4, Kampfkarte in Phase 5. */
export default function SpielfeldPage() {
  const { geraet } = useStand();
  const istSL = geraet.aktiveRolle.art === 'spielleitung';
  return (
    <Page title={istSL ? 'Würfel' : 'Spielfeld'}>
      <WuerfelBereich />
      {!istSL ? (
        <Card kind="soft">
          <p className="muted">Erkundung und Kampfkarte kommen in den Phasen 4 und 5.</p>
        </Card>
      ) : null}
    </Page>
  );
}
