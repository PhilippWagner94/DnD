import { useState } from 'react';
import { PinFeld } from '../../components/PinFeld';
import { Button } from '../../components/ui';
import { pinPruefen } from '../../lib/pin';
import { rolleZuruecksetzen } from '../../lib/rolle';
import { setzeEntsperrt, setzeGeraet, useStand } from '../../store/store';

/** Beim Start als Spielleitung: erst PIN, damit niemand versehentlich im Spielleiter-Bereich landet. */
export default function PinSperre() {
  const { geraet } = useStand();
  const [fehler, setFehler] = useState<string | undefined>();
  return (
    <div className="start" data-test="pinsperre">
      <div className="wappen">👑</div>
      <h1>Spielleitung</h1>
      <div className="card">
        <PinFeld
          modus="eingeben"
          fehler={fehler}
          onFertig={async (pin) => {
            if (await pinPruefen(pin, geraet.id, geraet.pinHash)) setzeEntsperrt(true);
            else setFehler('Falsche PIN.');
          }}
        />
      </div>
      <Button kind="secondary" block onClick={() => setzeGeraet(rolleZuruecksetzen)}>
        Andere Rolle wählen
      </Button>
    </div>
  );
}
