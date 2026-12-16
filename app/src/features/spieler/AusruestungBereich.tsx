import { useState } from 'react';
import { Button, Card, Chip, Section, Sheet } from '../../components/ui';
import { ELEMENTE } from '../../data/balance';
import { itemBeschreibung, SLOT_NAME, type Slot } from '../../data/items';
import { klassenSkills, type Skill } from '../../data/skills';
import { angelegt, anlegen, gelernteSkills, inventarEintraege, passendFuer, resistenzen, ruestungsWert, skillsOffen, SLOTS, type InventarEintrag } from '../../lib/ausruestung';
import { gegenstandBenutzen, verschenken } from '../../lib/inventar';
import { holeStand, neueId } from '../../store/store';
import { useMitspieler } from '../spiel/gemeinsam';
import type { Charakter } from '../../lib/typen';
import { stufe } from '../../lib/werte';
import { charakterSpeichern } from '../../store/store';

function skillText(s: Skill): string {
  const w = s.wirkung;
  if (w.typ === 'angriff') return `${w.wuerfel}+${w.bonus} · Reichweite ${w.reichweite}${w.element ? ` · ${ELEMENTE[w.element]}` : ''} · ${w.mana ? `${w.mana} Mana` : '1× pro Kampf'}`;
  if (w.typ === 'heilen') return `heilt ${w.wuerfel}+${w.bonus} · Reichweite ${w.reichweite} · ${w.mana ? `${w.mana} Mana` : '1× pro Kampf'}`;
  return 'immer aktiv';
}

/** Ausrüstung, Inventar und Skills auf dem Charakterblatt (KONZEPT Abschnitte 10 und 12). */
export function AusruestungBereich({ c, steuerbar }: { c: Charakter; steuerbar: boolean }) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [skillWahl, setSkillWahl] = useState(false);
  const [geben, setGeben] = useState<InventarEintrag | null>(null);
  const [meldung, setMeldung] = useState('');
  const andere = useMitspieler().filter((x) => x.id !== c.id);
  const an = angelegt(c);
  const lv = stufe(c);
  const offen = skillsOffen(c, lv);
  const gelernt = gelernteSkills(c);
  const waehlbar = klassenSkills(c.klasse).filter((s) => s.abLevel <= lv && !gelernt.some((g) => g.id === s.id));
  const res = resistenzen(c);

  return (
    <>
      <Section title="Ausrüstung" />
      <div className="list" data-test="ausruestung">
        {SLOTS.map((s) => {
          const i = an[s];
          return (
            <button key={s} className="row ausruestung-zeile" disabled={!steuerbar} onClick={() => setSlot(s)} data-test={`slot-${s}`}>
              <div className="main">
                <div className="title">
                  {SLOT_NAME[s]}: {i ? i.name : <span className="muted">–</span>}
                </div>
                {i ? <div className="sub">{itemBeschreibung(i)}</div> : null}
              </div>
              {steuerbar ? <span className="chev">›</span> : null}
            </button>
          );
        })}
      </div>
      <p className="muted klein">
        Rüstung {ruestungsWert(c)}
        {res.length ? ` · resistent gegen ${res.map((e) => ELEMENTE[e]).join(', ')}` : ''}
      </p>

      <Section title="Inventar" />
      <Card kind="soft">
        <div data-test="inventar">
          {inventarEintraege(c).map((e) => {
            const verbrauch = e.item?.typ === 'sonstiges' && !!e.item.verbrauch;
            return (
              <div key={e.instanz} className="inventar-zeile" data-test={`inv-${e.schluessel}`}>
                <p>
                  {e.text} {e.herkunft === 'belohnung' ? <Chip>🎁</Chip> : null}
                  {e.item ? <small className="muted"> · {itemBeschreibung(e.item)}</small> : null}
                </p>
                {steuerbar ? (
                  <span className="inventar-knoepfe">
                    {verbrauch ? (
                      <button
                        className="chip-btn"
                        data-test="benutzen"
                        onClick={() => {
                          const r = gegenstandBenutzen(c, e.instanz, neueId());
                          if (r) {
                            charakterSpeichern(r.c);
                            setMeldung(r.text);
                          }
                        }}
                      >
                        Benutzen
                      </button>
                    ) : null}
                    {andere.length ? (
                      <button className="chip-btn" data-test="geben" onClick={() => setGeben(e)}>
                        Geben
                      </button>
                    ) : null}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        {meldung ? (
          <p className="muted" data-test="inventar-meldung">
            ✔ {meldung}
          </p>
        ) : null}
      </Card>

      <Sheet offen={!!geben} onClose={() => setGeben(null)} titel={geben ? `${geben.text} geben an …` : ''}>
        {geben ? (
          <div className="list" data-test="geben-an">
            {andere.map((x) => (
              <button
                key={x.id}
                className="row"
                onClick={() => {
                  const aktuell = holeStand().daten.charaktere.find((y) => y.id === c.id) ?? c;
                  charakterSpeichern(verschenken(aktuell, geben, x.id, neueId()));
                  setMeldung(`${geben.text} an ${x.name} gegeben.`);
                  setGeben(null);
                }}
              >
                <div className="main">
                  <div className="title">
                    {x.istTest ? '🧪 ' : ''}
                    {x.name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : null}
      </Sheet>

      <Section title="Skills" />
      <Card>
        <div data-test="skills">
          {gelernt.length ? (
            gelernt.map((s) => (
              <p key={s.id}>
                <b>{s.name}</b> – {s.beschreibung}
                <br />
                <small className="muted">{skillText(s)}</small>
              </p>
            ))
          ) : (
            <p className="muted">Ab Level 2 wählst du bei jedem Aufstieg einen Skill deiner Klasse.</p>
          )}
        </div>
        {steuerbar && offen > 0 && waehlbar.length ? (
          <Button block onClick={() => setSkillWahl(true)}>
            <span data-test="skill-waehlen">✨ Neuen Skill wählen ({offen} offen)</span>
          </Button>
        ) : null}
      </Card>

      <Sheet offen={!!slot} onClose={() => setSlot(null)} titel={slot ? `${SLOT_NAME[slot]} anlegen` : ''}>
        {slot ? (
          <div className="list" data-test="slot-wahl">
            {passendFuer(c, slot).map((i) => (
              <button
                key={i.id}
                className={`row ${an[slot]?.id === i.id ? 'aktiv' : ''}`}
                onClick={() => {
                  charakterSpeichern(anlegen(c, slot, i.id));
                  setSlot(null);
                }}
              >
                <div className="main">
                  <div className="title">{i.name}</div>
                  <div className="sub">{itemBeschreibung(i)}</div>
                </div>
              </button>
            ))}
            <button
              className="row"
              onClick={() => {
                charakterSpeichern(anlegen(c, slot, ''));
                setSlot(null);
              }}
            >
              <div className="main">
                <div className="title muted">nichts anlegen</div>
              </div>
            </button>
          </div>
        ) : null}
      </Sheet>

      <Sheet offen={skillWahl} onClose={() => setSkillWahl(false)} titel="Skill wählen">
        <div className="list" data-test="skill-liste">
          {waehlbar.map((s) => (
            <button
              key={s.id}
              className="row"
              data-test={`skill-${s.id}`}
              onClick={() => {
                charakterSpeichern({ ...c, skills: [...(c.skills ?? []), s.id] });
                setSkillWahl(false);
              }}
            >
              <div className="main">
                <div className="title">
                  {s.name} <small className="muted">ab Level {s.abLevel}</small>
                </div>
                <div className="sub">
                  {s.beschreibung} · {skillText(s)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
