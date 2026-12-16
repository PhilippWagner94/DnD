import { useEffect, useMemo, useState } from 'react';
import { Balken, Button, Card, Chip, Section } from '../../components/ui';
import { bildUrl, figurDatei, GEGNER } from '../../data/bilder';
import { klasseNachId } from '../../data/klassen';
import {
  amZug,
  angriffAuswerten,
  feld,
  FELD_NAME,
  heilMenge,
  heilZiele,
  kampfLage,
  lebt,
  siegEp,
  trefferChance,
  ziele,
  zugFelder,
  type KampfStand,
  type Teilnehmer,
} from '../../lib/kampf';
import { belohnungErstellen } from '../../lib/belohnung';
import { erzaehlen } from '../../lib/spielstand';
import type { Charakter, Geraet } from '../../lib/typen';
import { kampfAktion } from '../../store/kampf';
import { belohnungVergeben, spielAendern } from '../../store/spiel';
import { charakterSpeichern, holeStand, neueId, useStand } from '../../store/store';
import { wurfSenden } from '../../store/sync';
import { wurfAusfuehren } from '../../store/wuerfe';

/** Darf dieses Gerät den Teilnehmer steuern? Gegner und Testspieler: Spielleitung; Spielerfiguren: das Handy, das sie spielt. */
export function steuert(g: Geraet, t: Teilnehmer): boolean {
  if (t.art === 'gegner') return g.rolle === 'spielleitung';
  if (g.aktiveRolle.art === 'spieler' && g.aktiveRolle.id === t.charakterId) return true;
  return g.rolle === 'spielleitung' && g.aktiveRolle.art === 'spielleitung' && !!t.istTest;
}

/** Ist auf diesem Gerät jemand am Zug? (für das Symbol in der Leiste) */
export function kampfDran(g: Geraet, s: KampfStand): boolean {
  const a = amZug(s);
  return !!a && !s.ende && steuert(g, a);
}

function tokenBild(t: Teilnehmer, chars: Charakter[]): string | undefined {
  if (t.gegner) return bildUrl(GEGNER[t.gegner].datei);
  const c = chars.find((x) => x.id === t.charakterId);
  return c?.volk ? bildUrl(figurDatei(c.volk, c.geschlecht ?? 'w')) : undefined;
}

function ringFarbe(t: Teilnehmer, chars: Charakter[]): string {
  if (t.art === 'gegner') return 'var(--danger)';
  return klasseNachId(chars.find((x) => x.id === t.charakterId)?.klasse)?.farbe ?? 'var(--primary)';
}

function Token({ t, chars, klein }: { t: Teilnehmer; chars: Charakter[]; klein?: boolean }) {
  const bild = tokenBild(t, chars);
  return (
    <span className={`token ${t.art} ${lebt(t) ? '' : 'boden'} ${klein ? 'klein' : ''}`} style={{ borderColor: ringFarbe(t, chars) }} title={t.name}>
      {bild ? <img src={bild} alt="" /> : <b>{t.name.slice(0, 1)}</b>}
    </span>
  );
}

/** Kampfkarte für alle (KONZEPT Abschnitt 6): Reihenfolge, Raster mit erreichbaren Feldern, Angriff, Heilen, Zug beenden. */
export function KampfAnsicht({ s }: { s: KampfStand }) {
  const { geraet, daten } = useStand();
  const chars = daten.charaktere;
  const aktiv = amZug(s);
  const ichDran = !!aktiv && !s.ende && steuert(geraet, aktiv);
  const istSL = geraet.rolle === 'spielleitung' && geraet.aktiveRolle.art === 'spielleitung';
  const [auswahl, setAuswahl] = useState<string | null>(null);
  const felder = useMemo(() => (aktiv && ichDran ? zugFelder(s, aktiv) : new Map<string, number>()), [s, aktiv, ichDran]);
  const zielIds = new Set(aktiv && ichDran && !s.aktion ? ziele(s, aktiv).map((t) => t.id) : []);
  const heilIds = new Set(aktiv && ichDran && !s.aktion ? heilZiele(s, aktiv).map((t) => t.id) : []);
  const gewaehlt = s.teilnehmer.find((t) => t.id === auswahl);

  useEffect(() => {
    if (!ichDran) return;
    try {
      navigator.vibrate?.([80, 60, 80]);
    } catch {
      /* nicht überall erlaubt */
    }
  }, [ichDran, aktiv?.id, s.runde]);

  function tippe(x: number, y: number) {
    const t = s.teilnehmer.find((p) => p.x === x && p.y === y && (lebt(p) || !s.teilnehmer.some((q) => q.x === x && q.y === y && lebt(q))));
    if (t) {
      setAuswahl(t.id);
      return;
    }
    if (aktiv && felder.has(`${x},${y}`)) kampfAktion({ art: 'bewegen', kampfId: s.kampfId, wer: aktiv.id, x, y });
  }

  function wurfBasis(a: Teilnehmer) {
    return {
      wer: a.charakterId ?? a.id,
      name: a.name,
      geraet: geraet.id,
      istTest: geraet.testmodus || a.istTest || undefined,
      gesteuertVon: geraet.rolle === 'spielleitung' && a.art === 'spieler' ? ('spielleitung' as const) : undefined,
    };
  }

  function angreifen(ziel: Teilnehmer) {
    if (!aktiv) return;
    const st = aktiv.angriff.stat;
    const w = wurfAusfuehren({
      ...wurfBasis(aktiv),
      wuerfel: 'W20',
      anlass: `${aktiv.angriff.name} auf ${ziel.name}`,
      probe: st ? { stat: st, statWert: aktiv.angriff.statWert, schwierigkeit: ziel.verteidigung } : undefined,
    });
    const vorab = angriffAuswerten(aktiv, ziel, w.ergebnis, 0);
    const d = vorab.treffer ? wurfAusfuehren({ ...wurfBasis(aktiv), wuerfel: aktiv.angriff.wuerfel, anlass: `Schaden an ${ziel.name}` }) : undefined;
    const r = angriffAuswerten(aktiv, ziel, w.ergebnis, d?.ergebnis ?? 0);
    kampfAktion({ art: 'angriff', kampfId: s.kampfId, wer: aktiv.id, ziel: ziel.id, wurf: w.ergebnis, gesamt: r.gesamt, treffer: r.treffer, kritisch: r.kritisch, schadenWurf: d?.ergebnis ?? 0, schaden: r.schaden });
    void wurfSenden();
  }

  function heilen(ziel: Teilnehmer) {
    if (!aktiv) return;
    const w = wurfAusfuehren({ ...wurfBasis(aktiv), wuerfel: 'W6', anlass: `Heilt ${ziel.name}` });
    kampfAktion({ art: 'heilen', kampfId: s.kampfId, wer: aktiv.id, ziel: ziel.id, wurf: w.ergebnis, menge: heilMenge(aktiv, w.ergebnis) });
    void wurfSenden();
  }

  const lage = kampfLage(s);

  return (
    <div className="kampf" data-test="kampf">
      <div className={`kampf-kopf ${ichDran ? 'dran' : ''}`} data-test="kampf-kopf">
        <div>
          <div className="eyebrow">
            ⚔️ {s.titel} · Runde {s.runde}
            {s.istTest ? ' · Test' : ''}
          </div>
          {s.ende ? (
            <b data-test="kampf-ende">{s.ende.ergebnis === 'sieg' ? `🏆 Sieg! +${s.ende.ep} EP` : s.ende.ergebnis === 'flucht' ? '🏃 Geflohen' : '💀 Besiegt'}</b>
          ) : ichDran ? (
            <b data-test="du-bist-dran">Du bist dran: {aktiv?.name}</b>
          ) : (
            <b>Am Zug: {aktiv?.name}</b>
          )}
        </div>
        {ichDran && aktiv ? (
          <small className="muted">
            👣 {Math.max(0, aktiv.bewegung - s.bewegt)} · {s.aktion ? 'Aktion genutzt' : 'Aktion frei'}
          </small>
        ) : null}
      </div>

      <div className="reihenfolge" data-test="reihenfolge">
        {s.reihenfolge.map((id) => {
          const t = s.teilnehmer.find((x) => x.id === id)!;
          return (
            <button key={id} className={`rf ${id === aktiv?.id && !s.ende ? 'aktiv' : ''}`} onClick={() => setAuswahl(id)}>
              <Token t={t} chars={chars} klein />
              <small>{s.initiative[id] ?? ''}</small>
            </button>
          );
        })}
      </div>

      <div className="karte-rahmen">
        <div className="karte" style={{ gridTemplateColumns: `repeat(${s.karte.breite}, var(--zelle))` }} data-test="karte">
          {Array.from({ length: s.karte.hoehe }, (_, y) =>
            Array.from({ length: s.karte.breite }, (_, x) => {
              const f = feld(s.karte, x, y)!;
              const hier = s.teilnehmer.filter((t) => t.x === x && t.y === y).sort((a, b) => Number(lebt(b)) - Number(lebt(a)))[0];
              const gruen = felder.has(`${x},${y}`);
              const ziel = hier && (zielIds.has(hier.id) || heilIds.has(hier.id));
              return (
                <button
                  key={`${x},${y}`}
                  className={`zelle f${'.,#~k'.indexOf(f)} ${gruen ? 'gruen' : ''} ${ziel ? 'ziel' : ''} ${hier && hier.id === aktiv?.id && !s.ende ? 'aktiv' : ''} ${hier && hier.id === auswahl ? 'gewaehlt' : ''}`}
                  data-test={gruen ? 'feld-gruen' : hier ? `token-${hier.id}` : undefined}
                  title={FELD_NAME[f]}
                  onClick={() => tippe(x, y)}
                >
                  {hier ? <Token t={hier} chars={chars} /> : null}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {gewaehlt ? (
        <Card>
          <div className="auswahl" data-test="auswahl">
            <Token t={gewaehlt} chars={chars} />
            <div className="info">
              <b>
                {gewaehlt.name} {gewaehlt.art === 'gegner' ? <Chip kind="red">Gegner</Chip> : null} {!lebt(gewaehlt) ? <Chip kind="gray">am Boden</Chip> : null}
              </b>
              <div className="leiste leben">
                <Balken wert={gewaehlt.leben} max={gewaehlt.lebenMax} />
                <small>
                  {gewaehlt.leben}/{gewaehlt.lebenMax}
                </small>
              </div>
              <small className="muted">
                Verteidigung {gewaehlt.verteidigung}
                {gewaehlt.ruestung ? ` · Rüstung ${gewaehlt.ruestung}` : ''} · 👣 {gewaehlt.bewegung} · Reichweite {gewaehlt.angriff.reichweite}
              </small>
            </div>
          </div>
          <div className="knopfreihe">
            {aktiv && zielIds.has(gewaehlt.id) ? (
              <Button onClick={() => angreifen(gewaehlt)}>
                <span data-test="angreifen">
                  ⚔️ {aktiv.angriff.name} ({trefferChance(aktiv, gewaehlt)} %)
                </span>
              </Button>
            ) : null}
            {aktiv && heilIds.has(gewaehlt.id) ? (
              <Button onClick={() => heilen(gewaehlt)}>
                <span data-test="heilen">✚ Heilen</span>
              </Button>
            ) : null}
            {istSL && !s.ende
              ? [-5, -1, 1, 5].map((d) => (
                  <Button key={d} small kind="secondary" onClick={() => kampfAktion({ art: 'leben', kampfId: s.kampfId, wer: gewaehlt.id, delta: d })}>
                    {d > 0 ? `+${d}` : d} ❤️
                  </Button>
                ))
              : null}
          </div>
        </Card>
      ) : (
        <p className="muted klein">Tippe auf eine Figur für Details. Grüne Felder: dorthin kannst du gehen.</p>
      )}

      {!s.ende && aktiv ? (
        <div className="knopfreihe gross">
          {ichDran ? (
            <Button onClick={() => kampfAktion({ art: 'zugEnde', kampfId: s.kampfId, wer: aktiv.id })}>
              <span data-test="zug-beenden">Zug beenden</span>
            </Button>
          ) : null}
          {istSL && !ichDran ? (
            <Button kind="secondary" onClick={() => kampfAktion({ art: 'zugEnde', kampfId: s.kampfId, wer: aktiv.id })}>
              Zug von {aktiv.name} überspringen
            </Button>
          ) : null}
        </div>
      ) : null}

      {istSL && !s.ende ? <KampfEnde s={s} lage={lage} /> : null}

      <Section title="Kampfverlauf" />
      <div className="kampf-verlauf" data-test="kampf-verlauf">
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

/** Spielleitung beendet den Kampf; bei Sieg bekommt jede Spielerfigur die EP der besiegten Gegner. */
function KampfEnde({ s, lage }: { s: KampfStand; lage: ReturnType<typeof kampfLage> }) {
  const ep = siegEp(s);
  function beenden(ergebnis: 'sieg' | 'flucht' | 'niederlage') {
    const gewinn = ergebnis === 'sieg' ? ep : 0;
    kampfAktion({ art: 'ende', kampfId: s.kampfId, ergebnis, ep: gewinn });
    const von = holeStand().geraet.id;
    if (gewinn > 0) {
      for (const t of s.teilnehmer.filter((x) => x.art === 'spieler' && x.charakterId)) {
        belohnungVergeben(t.charakterId!, belohnungErstellen({ art: 'ep', wert: gewinn, grund: `Kampf: ${s.titel}` }, neueId(), von), (neu) => charakterSpeichern(neu));
      }
    }
    const text = ergebnis === 'sieg' ? `🏆 Kampf gewonnen: ${s.titel}. +${gewinn} EP für jeden.` : ergebnis === 'flucht' ? `🏃 Die Gruppe flieht aus dem Kampf: ${s.titel}.` : `💀 Die Gruppe unterliegt: ${s.titel}.`;
    spielAendern((x) => (x ? erzaehlen(x, text, [], von, neueId(), new Date(), 'belohnung') : x));
  }
  return (
    <Card kind={lage === 'laeuft' ? 'soft' : 'warn'}>
      <span className="feldname">Kampf beenden{lage === 'sieg' ? ' – alle Gegner besiegt!' : lage === 'niederlage' ? ' – alle Spieler am Boden' : ''}</span>
      <div className="knopfreihe">
        <Button small onClick={() => beenden('sieg')}>
          <span data-test="kampf-sieg">🏆 Sieg (+{ep} EP)</span>
        </Button>
        <Button small kind="secondary" onClick={() => beenden('flucht')}>
          🏃 Flucht
        </Button>
        <Button small kind="danger" onClick={() => beenden('niederlage')}>
          💀 Niederlage
        </Button>
      </div>
    </Card>
  );
}
