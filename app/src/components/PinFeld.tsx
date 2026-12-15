import { useState } from 'react';
import { pinGueltig } from '../lib/pin';
import { Button } from './ui';

/** PIN festlegen (mit Wiederholung) oder eingeben. Ziffernfeld mit großen Tippflächen. */
export function PinFeld({
  modus,
  onFertig,
  fehler,
}: {
  modus: 'festlegen' | 'eingeben';
  onFertig: (pin: string) => void;
  fehler?: string;
}) {
  const [pin, setPin] = useState('');
  const [erste, setErste] = useState<string | null>(null);
  const [hinweis, setHinweis] = useState<string | undefined>();
  const wiederholen = modus === 'festlegen' && erste !== null;

  function weiter() {
    if (!pinGueltig(pin)) {
      setHinweis('Bitte 4 bis 8 Ziffern.');
      return;
    }
    setHinweis(undefined);
    if (modus === 'eingeben') {
      onFertig(pin);
      setPin('');
    } else if (!wiederholen) {
      setErste(pin);
      setPin('');
    } else if (pin === erste) {
      onFertig(pin);
    } else {
      setHinweis('Die PINs stimmen nicht überein. Noch einmal von vorn.');
      setErste(null);
      setPin('');
    }
  }

  return (
    <div className="pin">
      <p className="pin-titel">
        {modus === 'eingeben' ? 'Spielleiter-PIN eingeben' : wiederholen ? 'PIN wiederholen' : 'Spielleiter-PIN festlegen (4–8 Ziffern)'}
      </p>
      <input
        data-test="pin"
        className="pin-eingabe"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
        onKeyDown={(e) => e.key === 'Enter' && weiter()}
      />
      {hinweis || fehler ? <p className="fehlertext">{hinweis ?? fehler}</p> : null}
      <Button block onClick={weiter}>
        {modus === 'eingeben' ? 'Entsperren' : wiederholen ? 'PIN speichern' : 'Weiter'}
      </Button>
    </div>
  );
}
