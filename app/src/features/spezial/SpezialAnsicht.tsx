import { useState } from 'react';
import { Balken, Button, Card, Section } from '../../components/ui';
import { STATS } from '../../data/balance';
import { MINISPIEL_FOLGEN } from '../../data/folgen';
import { ZEICHEN } from '../../data/raetsel';
import { erzaehlen } from '../../lib/spielstand';
import {
  labyrinthGehbar,
  labyrinthRichtung,
  labyrinthSichtbar,
  labyrinthWeg,
  labyrinthZiel,
  raetselSprueche,
  raetselTeile,
  rennPunkte,
  SPEZIAL_NAME,
  waechterNaehe,
  type LabyrinthStand,
  type RennFigur,
  type SpezialAufbau,
  type SpezialStand,
} from '../../lib/spezial';
import type { Folge, Geraet } from '../../lib/typen';
import { folgeAnwenden } from '../../store/folgen';
import { kampfAktion } from '../../store/kampf';
import { spielAendern } from '../../store/spiel';
import { holeStand, neueId, useStand } from '../../store/store';
import { wurfSenden } from '../../store/sync';
import { wurfAusfuehren } from '../../store/wuerfe';
import { FolgenListe } from '../spiel/FolgenKarte';
import { Empfaenger, useMitspieler } from '../spiel/gemeinsam';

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
              <div className="title">{a.verfolger.symbol ?? '👹'} {a.verfolger.name}</div>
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

const NAEHE: Record<string, string> = {
  schlaeft: '💤 schläft',
  fern: '👣 streift weit weg umher',
  hoerbar: '👂 ist zu hören',
  nah: '😨 schnauft ganz nah!',
};

function LabyrinthFeld({ s }: { s: SpezialStand }) {
  const { geraet } = useStand();
  const l = s.labyrinth!;
  const k = l.karte;
  const z = l.zug;
  const sl = istSL(geraet);
  const offen = !s.ende && !s.geschafft;
  const vorn = z?.figuren[z.dran];
  const darfZiehen = offen && (!vorn || steuertFigur(geraet, vorn));
  const sicht = labyrinthSichtbar(l);
  const wege = darfZiehen ? labyrinthGehbar(l) : new Map<string, { x: number; y: number }[]>();
  const weg = new Set(l.hinweis ? [`${l.x},${l.y}`, ...labyrinthWeg(k, l, labyrinthZiel(l)).map((p) => `${p.x},${p.y}`)] : []);
  const w = l.waechter;
  const naehe = waechterNaehe(l);

  function gehen(pfad: { x: number; y: number }[]) {
    // Jeder Schritt zählt einzeln; endet der Zug unterwegs (Sackgasse, Wächter), werden die restlichen übergangen
    for (const p of pfad) kampfAktion({ art: 'spSchritt', kampfId: s.id, x: p.x, y: p.y, ...(vorn ? { wer: vorn.id } : {}) });
  }

  return (
    <>
      <p className="muted klein">
        {z
          ? `Reihum führt eine andere Figur die Gruppe. Sammelt ${l.siegel.length} Siegel 🔷, erst dann öffnet sich die Mitte. Sackgassen beenden den Zug.`
          : 'Nebel: Ihr seht nur, wo ihr wart, und die Gänge direkt neben euch. Tippe auf ein helles Feld, um die Gruppe dorthin zu bewegen.'}
      </p>
      {z ? <LabyrinthLage l={l} naehe={naehe} /> : null}
      {offen && z && vorn ? (
        <Card kind={darfZiehen ? 'warn' : 'soft'}>
          <div className="anfrage" data-test="lab-zug">
            <div>
              <b>{vorn.name} führt</b>
              <p className="muted klein">
                {z.schritte === null ? `W6${vorn.bonus ? ` + ${vorn.bonus} (Wahrnehmung)` : ''} Schritte` : `Noch ${z.schritte} Schritte${darfZiehen ? ' – tippe auf ein grünes Feld' : ''}`}
              </p>
            </div>
            {darfZiehen && z.schritte === null ? (
              <Button
                onClick={() => {
                  const r = wurfAusfuehren({ ...wurfBasis(geraet, vorn), wuerfel: 'W6', anlass: 'Führt durchs Labyrinth' });
                  kampfAktion({ art: 'spLos', kampfId: s.id, wer: vorn.id, wurf: r.ergebnis });
                  void wurfSenden();
                }}
              >
                <span data-test="lab-los">🎲 Losgehen</span>
              </Button>
            ) : darfZiehen || sl ? (
              <Button small kind="secondary" onClick={() => kampfAktion({ art: 'spWeiter', kampfId: s.id, wer: vorn.id })}>
                <span data-test="lab-weiter">{darfZiehen ? 'Zug beenden' : 'Überspringen'}</span>
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}
      <div className="karte-rahmen">
        <div className={`labyrinth ${k.breite > 7 ? 'gross' : ''} ${s.aufbau.typ === 'labyrinth' && s.aufbau.stil === 'wurzel' ? 'wurzel' : ''}`} style={{ gridTemplateColumns: `repeat(${k.breite}, var(--zelle))` }} data-test="labyrinth">
          {Array.from({ length: k.hoehe }, (_, y) =>
            Array.from({ length: k.breite }, (_, x) => {
              const key = `${x},${y}`;
              const o = k.offen[y * k.breite + x];
              const zeigen = sl || sicht.has(key);
              const hier = l.x === x && l.y === y;
              const ziel = k.ziel.x === x && k.ziel.y === y;
              const pfad = wege.get(key);
              const siegel = l.siegel.includes(key) ? (l.gefunden.includes(key) ? '✔️' : '🔷') : '';
              const feld = hier
                ? '🧭'
                : w && w.x === x && w.y === y && zeigen
                  ? '👹'
                  : ziel && (zeigen || s.geschafft)
                    ? l.gefunden.length < l.siegel.length
                      ? '🚪'
                      : '✨'
                    : zeigen
                      ? siegel
                      : '';
              return (
                <button
                  key={key}
                  className={`lab ${zeigen ? '' : 'nebel'} ${pfad ? 'geht' : ''} ${weg.has(key) && zeigen ? 'markiert' : ''} ${sl && !sicht.has(key) ? 'sl-sicht' : ''}`}
                  style={{
                    borderTopColor: o & 1 ? 'transparent' : undefined,
                    borderRightColor: o & 2 ? 'transparent' : undefined,
                    borderBottomColor: o & 4 ? 'transparent' : undefined,
                    borderLeftColor: o & 8 ? 'transparent' : undefined,
                  }}
                  disabled={!pfad}
                  data-test={pfad ? 'lab-geht' : hier ? 'lab-gruppe' : undefined}
                  onClick={() => pfad && gehen(pfad)}
                >
                  {feld}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {sl && !l.hinweis && !s.ende ? (
        <div className="knopfreihe">
          <Button small kind="secondary" onClick={() => kampfAktion({ art: 'spHinweis', kampfId: s.id })}>
            ✨ Markierungen zeigen (Hilfe)
          </Button>
        </div>
      ) : null}
    </>
  );
}

/** Siegel, Richtung zum nächsten Ziel, Wächter und Schaden. */
function LabyrinthLage({ l, naehe }: { l: LabyrinthStand; naehe?: string }) {
  const schaden = l.zug!.figuren.filter((f) => l.schaden[f.id]);
  return (
    <div className="lab-lage" data-test="lab-lage">
      <span>
        🔷 {l.gefunden.length}/{l.siegel.length} Siegel
      </span>
      <span>
        🧭 {l.gefunden.length < l.siegel.length ? 'Nächstes Siegel' : 'Mitte'}: <b>{labyrinthRichtung(l)}</b>
      </span>
      {l.waechter && naehe ? (
        <span className={naehe === 'nah' ? 'gefahr' : ''}>
          {l.waechter.name} {NAEHE[naehe]}
        </span>
      ) : null}
      {schaden.length ? <span>{schaden.map((f) => `${f.name} −${l.schaden[f.id]} ❤️`).join(' · ')}</span> : null}
    </div>
  );
}

// ---------- Rätsel ----------

function Raetsel({ s, a }: { s: SpezialStand; a: Extract<SpezialAufbau, { typ: 'raetsel' }> }) {
  const { geraet } = useStand();
  const r = s.raetsel!;
  const sl = istSL(geraet);
  const ich = geraet.aktiveRolle.art === 'spieler' ? geraet.aktiveRolle.id : undefined;
  const teile = raetselTeile(a, ich);
  const meine = raetselSprueche(a, ich);
  const luege = a.sprueche?.find((x) => x.luege);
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
              {a.sprueche?.length ? (
                <small className="muted aufloesung">
                  {a.sprueche.map((x) => (
                    <span key={`${x.stelle}-${x.eigenschaft}`}>
                      <br />
                      {x.luege ? '🤥' : '✔'} Stelle {x.stelle + 1}, {a.figuren.find((f) => f.id === x.an)?.name}: „{x.text}“
                    </span>
                  ))}
                </small>
              ) : null}
            </p>
          ) : a.sprueche ? (
            meine.length ? (
              <>
                <p>Die Stimmen flüstern dir zu:</p>
                {meine.map((x) => (
                  <p key={`${x.stelle}-${x.eigenschaft}`} className="spruch" data-test="spruch">
                    <b>Stelle {x.stelle + 1}</b> „{x.text}“
                  </p>
                ))}
              </>
            ) : (
              <p className="muted">Zu dir sprechen die Stimmen nicht. Hör den anderen gut zu!</p>
            )
          ) : teile.length ? (
            teile.map((p) => (
              <p key={p}>
                Du erkennst: An <b>Stelle {p + 1}</b> gehört <span className="gross-zeichen">{a.code[p]}</span>
              </p>
            ))
          ) : (
            <p className="muted">Du kennst keinen Teil der Lösung. Hör den anderen gut zu!</p>
          )}
          <small className="muted">
            {luege
              ? 'Lest euch eure Sprüche vor. Zu jeder Stelle gehören zwei wahre Sprüche, zusammen passen sie auf genau ein Zeichen. Aber eine Stimme lügt: Widersprechen sich drei Sprüche zu einer Stelle, ist einer davon falsch.'
              : a.sprueche
                ? 'Zu jeder Stelle gehören zwei Sprüche. Zusammen passen sie auf genau ein Zeichen.'
                : 'Verratet euch eure Teile nur mündlich – nicht aufs Handy der anderen schauen.'}
          </small>
          {r.tipp && luege ? (
            <p data-test="raetsel-tipp">
              💡 Eine Stimme zittert: Über <b>Stelle {luege.stelle + 1}</b> wurde gelogen.
            </p>
          ) : null}
        </div>
      </Card>
      {offen ? (
        <>
          <div className="schloss" data-test="schloss">
            {a.code.map((_, p) => (
              <div key={p} className="schloss-stelle">
                <small className="muted">
                  Stelle {p + 1}
                  {eingabe[p] ? `: ${ZEICHEN[eingabe[p]] ?? ''}` : ''}
                </small>
                <div className="schloss-zeichen">
                  {a.zeichen.map((z) => (
                    <button
                      key={z}
                      aria-label={ZEICHEN[z]}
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
              <span data-test="schloss-oeffnen">🔓 Öffnen ({r.erlaubt - r.versuche.length} {r.erlaubt - r.versuche.length === 1 ? 'Versuch' : 'Versuche'})</span>
            </Button>
          </div>
        </>
      ) : null}
      {r.versuche.length ? (
        <div className="kampf-verlauf" data-test="versuche">
          {r.versuche.map((v, i) => (
            <p key={i}>
              {v.code.join(' ')} – {v.richtig} von {a.code.length} richtig
            </p>
          ))}
        </div>
      ) : null}
      {sl && !s.ende && !s.geschafft ? (
        <div className="knopfreihe">
          {luege && !r.tipp ? (
            <Button small kind="secondary" onClick={() => kampfAktion({ art: 'spTipp', kampfId: s.id })}>
              <span data-test="raetsel-tipp-geben">💡 Tipp: Wo wird gelogen?</span>
            </Button>
          ) : null}
          {s.gescheitert ? (
            <Button small kind="secondary" onClick={() => kampfAktion({ art: 'spVersuch', kampfId: s.id })}>
              <span data-test="raetsel-versuch">🔁 Noch ein Versuch</span>
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

// ---------- Ende (Spielleitung) ----------

function SpezialEnde({ s }: { s: SpezialStand }) {
  const [scheitern, setScheitern] = useState(false);
  const figurenIds = 'figuren' in s.aufbau ? (s.aufbau.figuren ?? []).map((f) => f.id) : [];
  const liste = useMitspieler().filter((c) => !figurenIds.length || figurenIds.includes(c.id));
  const [an, setAn] = useState<string[]>([]);

  function beenden(ergebnis: 'geschafft' | 'gescheitert' | 'abgebrochen', folge?: Folge) {
    kampfAktion({ art: 'spEnde', kampfId: s.id, ergebnis });
    if (ergebnis === 'abgebrochen') return;
    const von = holeStand().geraet.id;
    const text = ergebnis === 'geschafft' ? `🏆 Geschafft: ${s.titel}.` : `💥 Nicht geschafft: ${s.titel}.`;
    spielAendern((x) => (x ? erzaehlen(x, text, [], von, neueId(), new Date(), 'belohnung') : x));
    if (folge) folgeAnwenden(folge, an.length ? an : liste.map((c) => c.id), s.titel);
  }

  if (scheitern) {
    return (
      <Card kind="warn">
        <div data-test="spezial-folgen">
          <span className="feldname">Gescheitert: Wen trifft es?</span>
          <Empfaenger liste={liste} wert={an} onChange={setAn} />
          {s.aufbau.folgen?.length ? (
            <>
              <span className="feldname">Passend zur Szene</span>
              <FolgenListe folgen={s.aufbau.folgen} onWahl={(f) => beenden('gescheitert', f)} />
            </>
          ) : null}
          <span className="feldname">Ideen</span>
          <FolgenListe folgen={MINISPIEL_FOLGEN[s.aufbau.typ]} onWahl={(f) => beenden('gescheitert', f)} />
          <div className="knopfreihe">
            <Button small kind="secondary" onClick={() => beenden('gescheitert')}>
              Keine Konsequenz
            </Button>
            <Button small kind="secondary" onClick={() => setScheitern(false)}>
              Zurück
            </Button>
          </div>
        </div>
      </Card>
    );
  }
  return (
    <Card kind={s.geschafft || s.gescheitert ? 'warn' : 'soft'}>
      <span className="feldname">Beenden{s.geschafft ? ' – geschafft!' : s.gescheitert ? ' – gescheitert' : ''}</span>
      <div className="knopfreihe">
        <Button small onClick={() => beenden('geschafft')}>
          <span data-test="spezial-ende-geschafft">🏆 Geschafft</span>
        </Button>
        <Button
          small
          kind="secondary"
          onClick={() => {
            // Beim Rennen trifft es zunächst nur, wer nicht im Ziel ist
            const r = s.rennen;
            setAn(r?.imZiel.length ? liste.map((c) => c.id).filter((id) => !r.imZiel.includes(id)) : []);
            setScheitern(true);
          }}
        >
          <span data-test="spezial-ende-gescheitert">💥 Gescheitert …</span>
        </Button>
        <Button small kind="secondary" onClick={() => beenden('abgebrochen')}>
          ⏹️ Abbrechen
        </Button>
      </div>
      <small className="muted">Belohnung (EP, Gegenstände) vergibst du wie gewohnt im Pult. Bei „Gescheitert“ wählst du die Konsequenz.</small>
    </Card>
  );
}
