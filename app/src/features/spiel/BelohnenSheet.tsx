import { useEffect, useState } from 'react';
import { Button, ChipAuswahl, SelectField, Sheet, TextField } from '../../components/ui';
import { STATS } from '../../data/balance';
import { ITEMS, itemBeschreibung, itemSuchen } from '../../data/items';
import { ELEMENTE } from '../../data/balance';
import { SKILLS } from '../../data/skills';
import { EIGEN_START, eigenesItemBauen, PLATZ_NAME, type EigenAuswahl, type Platz } from '../../lib/eigenesItem';
import { belohnungErstellen, BelohnungFehler, belohnungText, DAUER_TEXT, type BelohnungEingabe } from '../../lib/belohnung';
import { erzaehlen } from '../../lib/spielstand';
import type { EffektDauer, Element, StatId, WuerfelArt } from '../../lib/typen';
import { belohnungVergeben, spielAendern } from '../../store/spiel';
import { charakterSpeichern, holeStand, neueId } from '../../store/store';
import { Empfaenger, useMitspieler } from './gemeinsam';

export interface BelohnenVorgabe {
  an?: string[];
  ep?: number;
  gegenstand?: string;
  grund?: string;
}

type Art = 'ep' | 'stat' | 'gegenstand';

/** Freie Belohnung der Spielleitung (KONZEPT Abschnitt 25): EP, Stat-Punkte (zeitweise oder dauerhaft), Gegenstände. */
export function BelohnenSheet({ offen, onClose, vorgabe, fertig }: { offen: boolean; onClose: () => void; vorgabe?: BelohnenVorgabe; fertig?: (text: string) => void }) {
  const liste = useMitspieler();
  const [art, setArt] = useState<Art>('ep');
  const [ep, setEp] = useState('25');
  const [stat, setStat] = useState<StatId>('staerke');
  const [wert, setWert] = useState(1);
  const [dauer, setDauer] = useState<EffektDauer | 'dauerhaft'>('naechsterKampf');
  const [gegenstand, setGegenstand] = useState('');
  const [eigen, setEigen] = useState<EigenAuswahl>(EIGEN_START);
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
      art === 'ep'
        ? { art, wert: Number(ep), grund }
        : art === 'stat'
          ? { art, stat, wert, dauer, grund }
          : { art, gegenstand, grund, item: itemSuchen(gegenstand) ? undefined : eigenesItemBauen(gegenstand, eigen, `eigen-${neueId()}`) };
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
    setEigen(EIGEN_START);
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
            {gegenstand.trim() && !itemSuchen(gegenstand) ? <EigenerGegenstand name={gegenstand} a={eigen} onChange={setEigen} /> : null}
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

const ELEMENT_OPTIONEN = (Object.keys(ELEMENTE) as Element[]).map((e) => ({ value: e, label: ELEMENTE[e] }));

/** Platz und Wirkung für einen selbst erfundenen Gegenstand. */
function EigenerGegenstand({ name, a, onChange }: { name: string; a: EigenAuswahl; onChange: (a: EigenAuswahl) => void }) {
  const set = (t: Partial<EigenAuswahl>) => onChange({ ...a, ...t });
  const item = eigenesItemBauen(name, a, 'vorschau');
  const ruestung = a.platz === 'schild' || a.platz === 'kopf' || a.platz === 'brust' || a.platz === 'beine';
  return (
    <div className="eigen-item" data-test="eigen-item">
      <span className="feldname">Eigener Gegenstand: Platz</span>
      <ChipAuswahl<Platz> optionen={(Object.keys(PLATZ_NAME) as Platz[]).map((p) => ({ value: p, label: PLATZ_NAME[p] }))} wert={a.platz} onChange={(platz) => set({ platz })} />
      {a.platz === 'waffe' ? (
        <>
          <span className="feldname">Schaden</span>
          <ChipAuswahl<WuerfelArt> optionen={(['W4', 'W6', 'W8'] as WuerfelArt[]).map((w) => ({ value: w, label: w }))} wert={a.wuerfel} onChange={(wuerfel) => set({ wuerfel })} />
          <ChipAuswahl<number> optionen={[1, 2, 4, 6].map((r) => ({ value: r, label: `Reichweite ${r}` }))} wert={a.reichweite} onChange={(reichweite) => set({ reichweite })} />
          <ChipAuswahl<Element> optionen={ELEMENT_OPTIONEN.slice(0, 4)} wert={a.schadensart} onChange={(schadensart) => set({ schadensart })} />
          <ChipAuswahl<StatId> optionen={STATS.filter((x) => ['staerke', 'geschick', 'intelligenz', 'glauben', 'charisma'].includes(x.id)).map((x) => ({ value: x.id, label: x.name }))} wert={a.waffenStat} onChange={(waffenStat) => set({ waffenStat })} />
        </>
      ) : null}
      {ruestung ? (
        <>
          <span className="feldname">Rüstung</span>
          <ChipAuswahl<number> optionen={[0, 1, 2, 3].map((r) => ({ value: r, label: String(r) }))} wert={a.ruestung} onChange={(r) => set({ ruestung: r })} />
        </>
      ) : null}
      {a.platz === 'verbrauch' ? (
        <>
          <span className="feldname">Heilt beim Benutzen</span>
          <ChipAuswahl<number> optionen={[0, 4, 8, 12].map((r) => ({ value: r, label: r ? `+${r} Leben` : 'nichts' }))} wert={a.leben} onChange={(leben) => set({ leben })} />
        </>
      ) : null}
      {a.platz !== 'sonstiges' ? (
        <>
          <span className="feldname">{a.platz === 'verbrauch' ? 'Stat-Bonus bis nach dem nächsten Kampf' : 'Wirkung: Stat-Bonus, solange angelegt'}</span>
          <ChipAuswahl<StatId | ''> optionen={[{ value: '', label: 'keiner' }, ...STATS.map((x) => ({ value: x.id, label: x.name }))]} wert={a.bonusStat ?? ''} onChange={(v) => set({ bonusStat: v || undefined })} />
          {a.bonusStat ? <ChipAuswahl<number> optionen={[1, 2, 3].map((r) => ({ value: r, label: `+${r}` }))} wert={a.bonusWert} onChange={(bonusWert) => set({ bonusWert })} /> : null}
        </>
      ) : null}
      {a.platz === 'waffe' || ruestung ? (
        <>
          <SelectField<Element | ''>
            label={a.platz === 'waffe' ? 'Element (Aura der Waffe)' : 'Resistenz (Aura)'}
            value={a.element ?? ''}
            onChange={(v) => set({ element: v || undefined })}
            options={[{ value: '', label: 'keins' }, ...ELEMENT_OPTIONEN.slice(4)]}
          />
          <SelectField<string>
            label="Skill, solange angelegt"
            value={a.skill ?? ''}
            onChange={(v) => set({ skill: v || undefined })}
            options={[{ value: '', label: 'keiner' }, ...SKILLS.filter((x) => x.wirkung.typ !== 'passiv').map((x) => ({ value: x.id, label: `${x.name}${x.wirkung.typ !== 'passiv' && x.wirkung.mana ? ` (${x.wirkung.mana} Mana)` : ''}` }))]}
          />
        </>
      ) : null}
      {item ? (
        <p className="muted klein" data-test="eigen-vorschau">
          Vorschau: {item.name} · {itemBeschreibung(item)}
        </p>
      ) : null}
    </div>
  );
}
