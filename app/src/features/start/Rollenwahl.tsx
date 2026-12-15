import { useState } from 'react';
import { PinFeld } from '../../components/PinFeld';
import { Button } from '../../components/ui';
import { pinHash, pinPruefen } from '../../lib/pin';
import { rolleWaehlen } from '../../lib/rolle';
import { spielleitungStatus } from '../../lib/tisch';
import { setzeEntsperrt, setzeGeraet, useStand } from '../../store/store';
import { spielleitungAnmelden, useSync } from '../../store/sync';

type Schritt = 'wahl' | 'rueckfrage' | 'pin';

/** Startbildschirm: Spielleitung oder Spieler. Die Wahl wird auf dem Gerät gemerkt und ist wechselbar. */
export default function Rollenwahl() {
  const { geraet } = useStand();
  const sync = useSync();
  const [schritt, setSchritt] = useState<Schritt>('wahl');
  const [name, setName] = useState(geraet.name);
  const [pinFehler, setPinFehler] = useState<string | undefined>();
  const sl = spielleitungStatus(sync.tisch, geraet.id);

  function nameSpeichern() {
    setzeGeraet((g) => ({ ...g, name: name.trim() }));
  }

  async function pinFertig(pin: string) {
    if (geraet.pinHash) {
      if (!(await pinPruefen(pin, geraet.id, geraet.pinHash))) {
        setPinFehler('Falsche PIN.');
        return;
      }
    } else {
      const hash = await pinHash(pin, geraet.id);
      setzeGeraet((g) => ({ ...g, pinHash: hash }));
    }
    setzeEntsperrt(true);
    setzeGeraet((g) => rolleWaehlen(g, 'spielleitung'));
    void spielleitungAnmelden();
  }

  return (
    <div className="start" data-test="rollenwahl">
      <div className="wappen">🎲</div>
      <h1>Sudeki</h1>
      <p className="untertitel">Unsere Pen-and-Paper-Runde</p>

      {schritt === 'wahl' ? (
        <>
          <label className="field">
            <span>Dein Name</span>
            <input data-test="name" value={name} placeholder="z. B. Philipp" onChange={(e) => setName(e.target.value)} onBlur={nameSpeichern} />
          </label>
          <p className="frage">Wie spielst du heute?</p>
          <button
            className="rollenkarte"
            data-test="rolle-spielleitung"
            onClick={() => {
              nameSpeichern();
              setSchritt('rueckfrage');
            }}
          >
            <span className="ico">👑</span>
            <span>
              <b>Spielleitung</b>
              <small>Führt durch die Geschichte, steuert Gegner</small>
              {sl.art === 'andere' ? <small className="warnung">Schon vergeben an {sl.name}</small> : null}
            </span>
          </button>
          <button
            className="rollenkarte"
            data-test="rolle-spieler"
            onClick={() => {
              nameSpeichern();
              setzeGeraet((g) => rolleWaehlen({ ...g, name: name.trim() }, 'spieler'));
            }}
          >
            <span className="ico">🛡️</span>
            <span>
              <b>Spieler</b>
              <small>Spielt einen eigenen Charakter</small>
            </span>
          </button>
        </>
      ) : null}

      {schritt === 'rueckfrage' ? (
        <div className="card warn" data-test="rueckfrage">
          <h2>Wirklich Spielleitung?</h2>
          <p>Es gibt nur eine.</p>
          {sl.art === 'andere' ? (
            <p data-test="sl-vergeben">
              Laut Sync ist <b>{sl.name}</b> schon Spielleitung (seit {new Date(sl.seit).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}).
              Wenn du weitermachst, übernimmst du.
            </p>
          ) : null}
          <div className="knopfreihe">
            <Button kind="secondary" onClick={() => setSchritt('wahl')}>
              Abbrechen
            </Button>
            <Button onClick={() => setSchritt('pin')}>Ja, ich leite</Button>
          </div>
        </div>
      ) : null}

      {schritt === 'pin' ? (
        <div className="card">
          <PinFeld modus={geraet.pinHash ? 'eingeben' : 'festlegen'} onFertig={pinFertig} fehler={pinFehler} />
          <Button kind="secondary" block onClick={() => setSchritt('wahl')}>
            Zurück
          </Button>
        </div>
      ) : null}
    </div>
  );
}
