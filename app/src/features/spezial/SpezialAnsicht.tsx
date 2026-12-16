import { useState } from 'react';
import { Balken, Button, Card, Section } from '../../components/ui';
import { STATS } from '../../data/balance';
import { erzaehlen } from '../../lib/spielstand';
import {
  ausgaenge,
  labyrinthSichtbar,
  raetselTeile,
  rennPunkte,
  SPEZIAL_NAME,
  type RennFigur,
  type SpezialAufbau,
  type SpezialStand,
} from '../../lib/spezial';
import type { Geraet } from '../../lib/typen';
import { kampfAktion } from '../../store/kampf';
import { spielAendern } from '../../store/spiel';
import { holeStand, neueId, useStand } from '../../store/store';
import { wurfSenden } from '../../store/sync';
import { wurfAusfuehren } from '../../store/wuerfe';

function istSL(g: Geraet): boolean {
  return g.rolle === 'spielleitung' && g.aktiveRolle.art === 'spielleitung';
}

/** Darf dieses Gerät für die Figur würfeln? Eigene Figur, oder Spielleitung für Testspieler. */
function steuertFigur(g: Geraet, f: { id: string; istTest?: boolean }): boolean {
  if (g.aktiveRolle.art === 'spieler' && g.aktiveRolle.id === f.id) return true;
  return istSL(g) && !!f.istTest;
}

/** Spezialfeld für alle (KONZEPT Abschnitt 7): Rennen, Labyrinth oder Rätsel. */
export function SpezialAnsicht({ s }: { s: SpezialStand }) {
  const { geraet } = useStand();
  const typ = SPEZIAL_NAME[s.aufbau.typ];
  return (
    <div className="spezial" data-test="spezial">
      <div className="kampf-kopf">
        <div>
          <div className="eyebrow">
            {typ.symbol} {typ.name}
            {s.istTest ? ' · Test' : ''}
          </div>
          <b>{s.titel}</b>
        </div>
        {s.geschafft ? <span data-test="spezial-geschafft">🏆</span> : s.gescheitert ? <span>💥</span> : null}
      </div>
      {s.aufbau.typ === 'rennen' && s.rennen ? <Rennen s={s} a={s.aufbau} /> : null}
      {s.aufbau.typ === 'labyrinth' && s.labyrinth ? <LabyrinthFeld s={s} /> : null}
      {s.aufbau.typ === 'raetsel' && s.raetsel ? <Raetsel s={s} a={s.aufbau} /> : null}
      {istSL(geraet) && !s.ende ? <SpezialEnde s={s} /> : null}
      <Section title="Verlauf" />
      <div className="kampf-verlauf" data-test="spezial-verlauf">
        {[...s.verlauf]
          .reverse()
          .slice(0, 8)
          .map((z, i) => (
            <p key={i}>{z}</p>
          ))}
      </div>
    </div>
  );
}

function wurfBasis(g: Geraet, f: { id: string; name: string; istTest?: boolean }) {
  return {
    wer: f.id,
    name: f.name,
    geraet: g.id,
    istTest: g.testmodus || f.istTest || undefined,
    gesteuertVon: istSL(g) ? ('spielleitung' as const) : undefined,
  };
}

// ---------- Rennen ----------

function Rennen({ s, a }: { s: SpezialStand; a: Extract<SpezialAufbau, { typ: 'rennen' }> }) {
  const { geraet } = useStand();
  const r = s.rennen!;
  const stat = STATS.find((x) => x.id === a.stat)?.name ?? a.stat;
  const boostStat = STATS.find((x) => x.id === a.boostStat)?.name ?? a.boostStat;
  const meine = a.figuren.filter((f) => steuertFigur(geraet, f) && !r.imZiel.includes(f.id) && !r.gezogen.includes(f.id));
  const verfolgerDabei = !!a.verfolger && r.runde >= a.verfolger.ab;

  function ziehen(f: RennFigur, boost: boolean) {
    const w = wurfAusfuehren({ ...wurfBasis(geraet, f), wuerfel: 'W20', anlass: `${a.was} (${stat})` });
    const b = boost ? wurfAusfuehren({ ...wurfBasis(geraet, f), wuerfel: 'W6', anlass: `Boost (${boostStat})` }) : undefined;
    kampfAktion({ art: 'spRennen', kampfId: s.id, wer: f.id, wurf: w.ergebnis, boost: b?.ergebnis });
    void wurfSenden();
  }

  function rundeBeenden() {
    const v = a.verfolger;
    if (!v || !verfolgerDabei) {
      kampfAktion({ art: 'spVerfolger', kampfId: s.id, wurf: 0, schaden: 0 });
      return;
    }
    const basis = { wer: 'verfolger', name: v.name, geraet: geraet.id, istTest: geraet.testmodus || s.istTest || undefined };
    const w = wurfAusfuehren({ ...basis, wuerfel: 'W20', anlass: `${v.name} holen auf (+${v.bonus})` });
    const d = wurfAusfuehren({ ...basis, wuerfel: v.schaden, anlass: `Schaden durch ${v.name}` });
    kampfAktion({ art: 'spVerfolger', kampfId: s.id, wurf: w.ergebnis, schaden: d.ergebnis });
    void wurfSenden();
  }

  const fehlen = a.figuren.filter((f) => !r.imZiel.includes(f.id) && !r.gezogen.includes(f.id));
  return (
    <>
      <p className="muted klein">
        Runde {r.runde} · Ziel {a.ziel} Punkte · Jede Runde W20 + {stat}/2, einmal Boost: + W6 + {boostStat}
        {a.verfolger ? ` · ${a.verfolger.name} ab Runde ${a.verfolger.ab}` : ''}
      </p>
      <div className="list rennbahn" data-test="rennbahn">
        {a.figuren.map((f) => (
          <div key={f.id} className="row" data-test={`renner-${f.id}`}>
            <div className="main">
              <div className="title">
                {f.name} {r.imZiel.includes(f.id) ? `🏁 Platz ${r.platz.indexOf(f.id) + 1}` : r.gezogen.includes(f.id) ? '✓' : ''}
                {r.schaden[f.id] ? <span className="muted"> · −{r.schaden[f.id]} ❤️</span> : null}
              </div>
              <div className="leiste">
                <Balken wert={r.punkte[f.id] ?? 0} max={a.ziel} />
                <small data-test={`punkte-${f.id}`}>{r.punkte[f.id] ?? 0}</small>
              </div>
            </div>
          </div>
        ))}
        {a.verfolger ? (
          <div className="row verfolger">
            <div className="main">
              <div className="title">🦈 {a.verfolger.name}</div>
              <div className="leiste">
                <Balken wert={r.verfolger} max={a.ziel} ueber />
                <small>{r.verfolger}</small>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      {!s.ende && !s.geschafft
        ? meine.map((f) => (
            <Card key={f.id}>
              <b>{f.name} ist dran</b>
              <p className="muted klein">Durchschnitt etwa {rennPunkte(f, 10)} Punkte, mit Boost etwa {rennPunkte(f, 10, 3)}.</p>
              <div className="knopfreihe">
                <Button onClick={() => ziehen(f, false)}>
                  <span data-test="rennen-wurf">🎲 {a.was}</span>
                </Button>
                <Button kind="secondary" disabled={r.boostGenutzt.includes(f.id)} onClick={() => ziehen(f, true)}>
                  <span data-test="rennen-boost">⚡ Boost{r.boostGenutzt.includes(f.id) ? ' (genutzt)' : ''}</span>
                </Button>
              </div>
            </Card>
          ))
        : null}
      {istSL(geraet) && !s.ende && !s.geschafft ? (
        <div className="knopfreihe">
          <Button kind={fehlen.length ? 'secondary' : undefined} onClick={rundeBeenden}>
            <span data-test="runde-beenden">
              Runde beenden{verfolgerDabei ? ` (${a.verfolger!.name} würfeln)` : ''}
              {fehlen.length ? ` – ${fehlen.length} fehlen noch` : ''}
            </span>
          </Button>
        </div>
      ) : null}
    </>
  );
}

// ---------- Labyrinth ----------

function LabyrinthFeld({ s }: { s: SpezialStand }) {
  const { geraet } = useStand();
  const l = s.labyrinth!;
  const k = l.karte;
  const sicht = labyrinthSichtbar(l);
  const weiter = new Set(ausgaenge(k, l).map((p) => `${p.x},${p.y}`));
  const weg = new Set(l.hinweis ? k.weg : []);
  const sl = istSL(geraet);
  return (
    <>
      <p className="muted klein">
        Nebel: Ihr seht nur, wo ihr wart, und die Gänge direkt neben euch. Tippe auf ein helles Feld, um die Gruppe dorthin zu bewegen.
        {l.sackgassen ? ` Sackgassen: ${l.sackgassen}.` : ''}
      </p>
      <div className="karte-rahmen">
        <div className="labyrinth" style={{ gridTemplateColumns: `repeat(${k.breite}, var(--zelle))` }} data-test="labyrinth">
          {Array.from({ length: k.hoehe }, (_, y) =>
            Array.from({ length: k.breite }, (_, x) => {
              const key = `${x},${y}`;
              const o = k.offen[y * k.breite + x];
              const zeigen = sl || sicht.has(key);
              const hier = l.x === x && l.y === y;
              const ziel = k.ziel.x === x && k.ziel.y === y;
              const geht = weiter.has(key) && !s.ende && !s.geschafft;
              return (
                <button
                  key={key}
                  className={`lab ${zeigen ? '' : 'nebel'} ${geht ? 'geht' : ''} ${weg.has(key) && zeigen ? 'markiert' : ''} ${sl && !sicht.has(key) ? 'sl-sicht' : ''}`}
                  style={{
                    borderTopColor: o & 1 ? 'transparent' : undefined,
                    borderRightColor: o & 2 ? 'transparent' : undefined,
                    borderBottomColor: o & 4 ? 'transparent' : undefined,
                    borderLeftColor: o & 8 ? 'transparent' : undefined,
                  }}
                  disabled={!geht}
                  data-test={geht ? 'lab-geht' : hier ? 'lab-gruppe' : undefined}
                  onClick={() => kampfAktion({ art: 'spSchritt', kampfId: s.id, x, y })}
                >
                  {hier ? '🧭' : ziel && (zeigen || s.geschafft) ? '✨' : ''}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {sl && !l.hinweis && !s.ende ? (
        <div className="knopfreihe">
          <Button small kind="secondary" onClick={() => kampfAktion({ art: 'spHinweis', kampfId: s.id })}>
            ❄️ Markierungen zeigen (Zeichen gedeutet)
          </Button>
        </div>
      ) : null}
    </>
  );
}

// ---------- Rätsel ----------

function Raetsel({ s, a }: { s: SpezialStand; a: Extract<SpezialAufbau, { typ: 'raetsel' }> }) {
  const { geraet } = useStand();
  const r = s.raetsel!;
  const sl = istSL(geraet);
  const ich = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const teile = raetselTeile(a, ich);
  const [eingabe, setEingabe] = useState<string[]>(() => a.code.map(() => ''));
  const offen = !s.ende && !s.geschafft && !s.gescheitert;
  return (
    <>
      <p className="vorlesen">{a.frage}</p>
      <Card kind="soft">
        <div data-test="raetsel-teil">
          {sl ? (
            <p>
              🔑 Lösung (nur Spielleitung): <b>{a.code.join(' ')}</b>
            </p>
          ) : teile.length ? (
            teile.map((p) => (
              <p key={p}>
                Du erkennst: An <b>Stelle {p + 1}</b> gehört <span className="gross-zeichen">{a.code[p]}</span>
              </p>
            ))
          ) : (
            <p className="muted">Du kennst keinen Teil der Lösung. Hör den anderen gut zu!</p>
          )}
          <small className="muted">Verratet euch eure Teile nur mündlich – nicht aufs Handy der anderen schauen.</small>
        </div>
      </Card>
      {offen ? (
        <>
          <div className="schloss" data-test="schloss">
            {a.code.map((_, p) => (
              <div key={p} className="schloss-stelle">
                <small className="muted">Stelle {p + 1}</small>
                <div className="schloss-zeichen">
                  {a.zeichen.map((z) => (
                    <button
                      key={z}
                      className={eingabe[p] === z ? 'on' : ''}
                      data-test={`zeichen-${p}-${a.zeichen.indexOf(z)}`}
                      onClick={() => setEingabe((alt) => alt.map((x, i) => (i === p ? z : x)))}
                    >
                      {z}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="knopfreihe">
            <Button
              disabled={eingabe.some((z) => !z)}
              onClick={() => {
                kampfAktion({ art: 'spEingabe', kampfId: s.id, wer: ich, code: eingabe });
                setEingabe(a.code.map(() => ''));
              }}
            >
              <span data-test="schloss-oeffnen">🔓 Öffnen ({a.versuche - r.versuche.length} Versuche)</span>
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}

// ---------- Ende (Spielleitung) ----------

function SpezialEnde({ s }: { s: SpezialStand }) {
  function beenden(ergebnis: 'geschafft' | 'gescheitert' | 'abgebrochen') {
    kampfAktion({ art: 'spEnde', kampfId: s.id, ergebnis });
    if (ergebnis === 'abgebrochen') return;
    const von = holeStand().geraet.id;
    const text = ergebnis === 'geschafft' ? `🏆 Geschafft: ${s.titel}.` : `💥 Nicht geschafft: ${s.titel}.`;
    spielAendern((x) => (x ? erzaehlen(x, text, [], von, neueId(), new Date(), 'belohnung') : x));
  }
  return (
    <Card kind={s.geschafft || s.gescheitert ? 'warn' : 'soft'}>
      <span className="feldname">Beenden{s.geschafft ? ' – geschafft!' : s.gescheitert ? ' – gescheitert' : ''}</span>
      <div className="knopfreihe">
        <Button small onClick={() => beenden('geschafft')}>
          <span data-test="spezial-ende-geschafft">🏆 Geschafft</span>
        </Button>
        <Button small kind="secondary" onClick={() => beenden('gescheitert')}>
          💥 Gescheitert
        </Button>
        <Button small kind="secondary" onClick={() => beenden('abgebrochen')}>
          ⏹️ Abbrechen
        </Button>
      </div>
      <small className="muted">Belohnung (EP, Gegenstände) vergibst du wie gewohnt im Pult.</small>
    </Card>
  );
}
