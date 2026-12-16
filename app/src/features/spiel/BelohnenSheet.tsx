import { useEffect, useState } from 'react';
import { Button, ChipAuswahl, Sheet, TextField } from '../../components/ui';
import { STATS } from '../../data/balance';
import { ITEMS } from '../../data/items';
import { belohnungErstellen, BelohnungFehler, belohnungText, DAUER_TEXT, type BelohnungEingabe } from '../../lib/belohnung';
import { erzaehlen } from '../../lib/spielstand';
import type { EffektDauer, StatId } from '../../lib/typen';
import { belohnungVergeben, spielAendern } from '../../store/spiel';
import { charakterSpeichern, holeStand, neueId } from '../../store/store';
import { Empfaenger, useMitspieler } from './gemeinsam';

export interface BelohnenVorgabe {
  an?: string[];
  ep?: number;
  gegenstand?: string;
  grund?: string;
}

type Art = BelohnungEingabe['art'];

/** Freie Belohnung der Spielleitung (KONZEPT Abschnitt 25): EP, Stat-Punkte (zeitweise oder dauerhaft), Gegenstände. */
export function BelohnenSheet({ offen, onClose, vorgabe, fertig }: { offen: boolean; onClose: () => void; vorgabe?: BelohnenVorgabe; fertig?: (text: string) => void }) {
  const liste = useMitspieler();
  const [art, setArt] = useState<Art>('ep');
  const [ep, setEp] = useState('25');
  const [stat, setStat] = useState<StatId>('staerke');
  const [wert, setWert] = useState(1);
  const [dauer, setDauer] = useState<EffektDauer | 'dauerhaft'>('naechsterKampf');
  const [gegenstand, setGegenstand] = useState('');
  const [grund, setGrund] = useState('');
  const [an, setAn] = useState<string[]>([]);
  const [fehler, setFehler] = useState('');

  useEffect(() => {
    if (!offen) return;
    setFehler('');
    setAn(vorgabe?.an ?? []);
    setGrund(vorgabe?.grund ?? '');
    if (vorgabe?.gegenstand) {
      setArt('gegenstand');
      setGegenstand(vorgabe.gegenstand);
    } else if (vorgabe?.ep) {
      setArt('ep');
      setEp(String(vorgabe.ep));
    }
  }, [offen, vorgabe]);

  function vergeben() {
    const empfaenger = an.length ? liste.filter((c) => an.includes(c.id)) : liste;
    if (!empfaenger.length) {
      setFehler('Es gibt noch keine fertigen Charaktere.');
      return;
    }
    const eingabe: BelohnungEingabe =
      art === 'ep' ? { art, wert: Number(ep), grund } : art === 'stat' ? { art, stat, wert, dauer, grund } : { art, gegenstand, grund };
    const von = holeStand().geraet.id;
    const texte: string[] = [];
    try {
      for (const c of empfaenger) {
        const b = belohnungErstellen(eingabe, neueId(), von);
        belohnungVergeben(c.id, b, (neu) => charakterSpeichern(neu));
        texte.push(`${c.name}: ${belohnungText(b, c)}`);
      }
    } catch (e) {
      setFehler(e instanceof BelohnungFehler ? e.message : 'Belohnung fehlgeschlagen.');
      return;
    }
    const zeile = `🎁 ${texte.join(' · ')}${grund.trim() ? ` – ${grund.trim()}` : ''}`;
    spielAendern((s) => (s ? erzaehlen(s, zeile, [], von, neueId(), new Date(), 'belohnung') : s));
    setGegenstand('');
    fertig?.(empfaenger.length === 1 ? texte[0] : `Belohnung an ${empfaenger.length} vergeben.`);
    onClose();
  }

  return (
    <Sheet offen={offen} onClose={onClose} titel="Belohnen">
      <div data-test="belohnen-sheet">
        <ChipAuswahl<Art>
          optionen={[
            { value: 'ep', label: '⭐ EP' },
            { value: 'stat', label: '💪 Stat-Punkte' },
            { value: 'gegenstand', label: '🎁 Gegenstand' },
          ]}
          wert={art}
          onChange={setArt}
        />
        {art === 'ep' ? (
          <>
            <ChipAuswahl<string> optionen={['10', '25', '50', '100'].map((v) => ({ value: v, label: `+${v}` }))} wert={ep} onChange={setEp} />
            <label className="field">
              <span>EP</span>
              <input data-test="belohnung-ep" inputMode="numeric" value={ep} onChange={(e) => setEp(e.target.value.replace(/[^\d-]/g, ''))} />
            </label>
          </>
        ) : null}
        {art === 'stat' ? (
          <>
            <span className="feldname">Wert</span>
            <ChipAuswahl<StatId> optionen={STATS.map((s) => ({ value: s.id, label: s.name }))} wert={stat} onChange={setStat} />
            <ChipAuswahl<number> optionen={[-2, -1, 1, 2, 3].map((v) => ({ value: v, label: v > 0 ? `+${v}` : String(v) }))} wert={wert} onChange={setWert} />
            <span className="feldname">Wie lange?</span>
            <ChipAuswahl<EffektDauer | 'dauerhaft'>
              optionen={(['naechsterKampf', 'rast', 'mission', 'dauerhaft'] as const).map((d) => ({ value: d, label: DAUER_TEXT[d] }))}
              wert={dauer}
              onChange={setDauer}
            />
          </>
        ) : null}
        {art === 'gegenstand' ? (
          <>
            <TextField label="Gegenstand, Waffe oder Rüstung" value={gegenstand} onChange={setGegenstand} placeholder="z. B. Seil, Frostdolch, Lederhelm" />
            <div className="item-vorschlaege" data-test="item-vorschlaege">
              {ITEMS.filter((i) => !gegenstand || i.name.toLowerCase().includes(gegenstand.toLowerCase()))
                .slice(0, 12)
                .map((i) => (
                  <button key={i.id} type="button" className={`chip ${gegenstand === i.name ? 'on' : ''}`} onClick={() => setGegenstand(i.name)} data-test={`item-${i.id}`}>
                    {i.name}
                  </button>
                ))}
            </div>
          </>
        ) : null}
        <TextField label="Grund (optional)" value={grund} onChange={setGrund} placeholder="z. B. kluge Idee am Eisberg" />
        <span className="feldname">Für wen?</span>
        <Empfaenger liste={liste} wert={an} onChange={setAn} />
        {fehler ? <p className="fehlertext">{fehler}</p> : null}
        <Button block onClick={vergeben}>
          <span data-test="belohnung-vergeben">Vergeben</span>
        </Button>
      </div>
    </Sheet>
  );
}
