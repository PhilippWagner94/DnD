import { useEffect, useMemo, useState } from 'react';
import { Balken, Button, Card, Chip, Section } from '../../components/ui';
import { PlatzhalterBild } from '../../components/Figur';
import { ausschnittStil, bildUrl, figurDatei, GEGNER } from '../../data/bilder';
import { klasseNachId } from '../../data/klassen';
import { skillNachId, skillWerte, zustandText, type Skill, type Zustand } from '../../data/skills';
import {
  abstand,
  amZug,
  angriffAuswerten,
  feld,
  feldVariante,
  FELD_NAME,
  heilMenge,
  heilZiele,
  kampfLage,
  lebt,
  siegEp,
  flaechenSchaden,
  mitZustand,
  skillAngriff,
  skillHeilMenge,
  skillMana,
  skillMoeglich,
  skillZiele as moeglicheSkillZiele,
  trefferChance,
  waffeBereit,
  ziele,
  zugFelder,
  type KampfStand,
  type LetzterAngriff,
  type Teilnehmer,
} from '../../lib/kampf';
import { belohnungErstellen } from '../../lib/belohnung';
import { erzaehlen } from '../../lib/spielstand';
import type { Charakter, Geraet, Wurf } from '../../lib/typen';
import { kampfAktion } from '../../store/kampf';
import { kartenBild, useBildDa } from '../spiel/GebietsKarte';
import { belohnungVergeben, spielAendern } from '../../store/spiel';
import { charakterSpeichern, holeStand, neueId, useStand } from '../../store/store';
import { wurfSenden } from '../../store/sync';
import { wurfAusfuehren } from '../../store/wuerfe';

type Modus = 'bewegen' | 'angreifen' | 'heilen' | 'skills';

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
  const ohneBild = t.gegner ? GEGNER[t.gegner].ohneBild : undefined;
  return (
    <span className={`token ${t.art} ${lebt(t) ? '' : 'boden'} ${klein ? 'klein' : ''}`} style={{ borderColor: ringFarbe(t, chars) }} title={t.name}>
      {ohneBild ? <PlatzhalterBild {...ohneBild} /> : bild ? <img src={bild} alt="" style={t.gegner ? ausschnittStil(GEGNER[t.gegner].datei) : undefined} /> : <b>{t.name.slice(0, 1)}</b>}
    </span>
  );
}

/** Kleines Zeichen für einen Zustand: Gift, Aussetzen, Vorteil oder Nachteil. */
function zustandSymbol(z: Zustand): string {
  if (z.aussetzen) return '💫';
  if (z.gift) return '☠️';
  const n = (z.treffer ?? 0) + (z.schaden ?? 0) + (z.verteidigung ?? 0) + (z.ruestung ?? 0) + (z.bewegung ?? 0);
  return n < 0 ? '🔻' : n > 0 ? '✨' : '👁️';
}

/** Kampfkarte für alle (KONZEPT Abschnitt 6): Reihenfolge, Raster mit erreichbaren Feldern, Angriff, Heilen, Zug beenden. */
export function KampfAnsicht({ s }: { s: KampfStand }) {
  const { geraet, daten } = useStand();
  const chars = daten.charaktere;
  const aktiv = amZug(s);
  const ichDran = !!aktiv && !s.ende && steuert(geraet, aktiv);
  const istSL = geraet.rolle === 'spielleitung' && geraet.aktiveRolle.art === 'spielleitung';
  const [auswahl, setAuswahl] = useState<string | null>(null);
  const [modus, setModus] = useState<Modus>('bewegen');
  const alleFelder = useMemo(() => (aktiv && ichDran ? zugFelder(s, aktiv) : new Map<string, number>()), [s, aktiv, ichDran]);
  const [skillId, setSkillId] = useState<string | null>(null);
  // Manuelles Würfeln (Einstellung am Charakter): erst Ziel antippen, dann selbst würfeln
  const [dialog, setDialog] = useState<WurfDialogDaten | null>(null);
  const manuell = !!aktiv && aktiv.art === 'spieler' && chars.find((c) => c.id === aktiv.charakterId)?.wuerfeln === 'manuell';
  const bereit = !!aktiv && waffeBereit(s, aktiv);
  const alleZiele = new Set(aktiv && ichDran && !s.aktion && bereit ? ziele(s, aktiv).map((t) => t.id) : []);
  const meineSkills = aktiv && ichDran ? (aktiv.skills ?? []).map(skillNachId).filter((k): k is Skill => !!k && k.wirkung.typ !== 'passiv') : [];
  const skill = modus === 'skills' && skillId ? meineSkills.find((k) => k.id === skillId) : undefined;
  const skillReichweite = skill && skill.wirkung.typ !== 'passiv' ? skill.wirkung.reichweite : 0;
  const skillZiele = new Set(
    aktiv && skill && !s.aktion && skillMoeglich(s, aktiv, skill) ? moeglicheSkillZiele(s, aktiv, skill).map((t) => t.id) : [],
  );
  const alleHeil = new Set(aktiv && ichDran && !s.aktion ? heilZiele(s, aktiv).map((t) => t.id) : []);
  // Zu Beginn jedes Zuges: Bewegen
  useEffect(() => {
    setModus('bewegen');
    setSkillId(null);
  }, [aktiv?.id, s.runde]);
  const felder = modus === 'bewegen' ? alleFelder : new Map<string, number>();
  const zielIds = modus === 'angreifen' ? alleZiele : skill?.wirkung.typ === 'angriff' ? skillZiele : new Set<string>();
  const heilIds = modus === 'heilen' ? alleHeil : skill?.wirkung.typ === 'heilen' || skill?.wirkung.typ === 'staerken' ? skillZiele : new Set<string>();
  const reichweite = !ichDran || !aktiv ? 0 : modus === 'angreifen' ? aktiv.angriff.reichweite : modus === 'heilen' ? 1 : skillReichweite;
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
      if (zielIds.has(t.id)) return angreifen(t);
      if (heilIds.has(t.id)) return heilen(t);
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
    const sk = skill?.wirkung.typ === 'angriff' ? skill : undefined;
    setModus('bewegen');
    setSkillId(null);
    if (manuell) return setDialog({ art: 'angriff', ziel, sk });
    const w = angriffW20(aktiv, ziel, sk);
    const d = angriffTrifft(aktiv, ziel, sk, w) ? schadenWurf(aktiv, ziel, sk) : undefined;
    angriffAbschliessen(aktiv, ziel, sk, w, d);
  }

  function angriffWerte(a: Teilnehmer, sk?: Skill) {
    return sk ? skillAngriff(a, sk)! : a.angriff;
  }
  function angriffW20(a: Teilnehmer, ziel: Teilnehmer, sk?: Skill): Wurf {
    const ang = angriffWerte(a, sk);
    return wurfAusfuehren({
      ...wurfBasis(a),
      wuerfel: 'W20',
      anlass: `${ang.name} auf ${ziel.name}`,
      probe: ang.stat ? { stat: ang.stat, statWert: ang.statWert, schwierigkeit: ziel.verteidigung - (mitZustand(a, ang).bonus - Math.floor(ang.statWert / 2)) } : undefined,
    });
  }
  function angriffTrifft(a: Teilnehmer, ziel: Teilnehmer, sk: Skill | undefined, w: Wurf): boolean {
    return angriffAuswerten(a, ziel, w.ergebnis, 0, angriffWerte(a, sk)).treffer;
  }
  function schadenWurf(a: Teilnehmer, ziel: Teilnehmer, sk?: Skill): Wurf {
    return wurfAusfuehren({ ...wurfBasis(a), wuerfel: angriffWerte(a, sk).wuerfel, anlass: `Schaden an ${ziel.name}` });
  }
  function angriffAbschliessen(a: Teilnehmer, ziel: Teilnehmer, sk: Skill | undefined, w: Wurf, d?: Wurf) {
    const r = angriffAuswerten(a, ziel, w.ergebnis, d?.ergebnis ?? 0, angriffWerte(a, sk));
    kampfAktion({ art: 'angriff', kampfId: s.kampfId, wer: a.id, ziel: ziel.id, wurf: w.ergebnis, gesamt: r.gesamt, treffer: r.treffer, kritisch: r.kritisch, schadenWurf: d?.ergebnis ?? 0, schaden: r.schaden, skill: sk?.id, ...(sk && r.treffer ? { weitere: flaechenSchaden(s, a, ziel, sk, d?.ergebnis ?? 0) } : {}) });
    void wurfSenden();
    return r;
  }

  function heilen(ziel: Teilnehmer) {
    if (!aktiv) return;
    if (skill?.wirkung.typ === 'staerken') {
      kampfAktion({ art: 'staerken', kampfId: s.kampfId, wer: aktiv.id, ziel: ziel.id, skill: skill.id });
      setModus('bewegen');
      setSkillId(null);
      return;
    }
    const sk = skill?.wirkung.typ === 'heilen' ? skill : undefined;
    setModus('bewegen');
    setSkillId(null);
    if (manuell) return setDialog({ art: 'heilen', ziel, sk });
    heilenAbschliessen(aktiv, ziel, sk, heilWurf(aktiv, ziel, sk));
  }
  function heilWurf(a: Teilnehmer, ziel: Teilnehmer, sk?: Skill): Wurf {
    return wurfAusfuehren({ ...wurfBasis(a), wuerfel: sk && sk.wirkung.typ === 'heilen' ? sk.wirkung.wuerfel : 'W6', anlass: `${sk ? `${sk.name}: ` : ''}Heilt ${ziel.name}` });
  }
  function heilenAbschliessen(a: Teilnehmer, ziel: Teilnehmer, sk: Skill | undefined, w: Wurf): number {
    const menge = sk ? skillHeilMenge(a, sk, w.ergebnis) : heilMenge(a, w.ergebnis);
    kampfAktion({ art: 'heilen', kampfId: s.kampfId, wer: a.id, ziel: ziel.id, wurf: w.ergebnis, menge, skill: sk?.id });
    void wurfSenden();
    return menge;
  }

  const lage = kampfLage(s);
  // Optionales Hintergrundbild je Boden (public/karten/kampf-<boden>.webp), sonst gezeichnete Kacheln
  const hintergrund = kartenBild(`kampf-${s.karte.boden ?? 'erde'}`);
  const hintergrundDa = useBildDa(hintergrund);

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
            👣 {Math.max(0, aktiv.bewegung - s.bewegt)}
            {aktiv.manaMax ? <span data-test="mana"> · 🔷 {aktiv.mana ?? 0}/{aktiv.manaMax}</span> : null} · {s.aktion ? 'Aktion genutzt' : 'Aktion frei'}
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

      {ichDran && aktiv ? (
        <div className="aktionsleiste" data-test="aktionsleiste">
          <button className={modus === 'bewegen' ? 'on' : ''} disabled={!alleFelder.size} onClick={() => setModus('bewegen')}>
            <span data-test="modus-bewegen">👣 Bewegen</span>
            <small>{Math.max(0, aktiv.bewegung - s.bewegt)} Felder</small>
          </button>
          <button className={modus === 'angreifen' ? 'on' : ''} disabled={s.aktion || !bereit} onClick={() => setModus('angreifen')}>
            <span data-test="modus-angreifen">⚔️ {aktiv.angriff.name}</span>
            <small>{s.aktion ? 'schon genutzt' : !bereit ? 'wird nachgeladen' : `Reichweite ${aktiv.angriff.reichweite} · ${alleZiele.size} Ziel${alleZiele.size === 1 ? '' : 'e'}`}</small>
          </button>
          {aktiv.heilt ? (
            <button className={modus === 'heilen' ? 'on' : ''} disabled={s.aktion} onClick={() => setModus('heilen')}>
              <span data-test="modus-heilen">✚ Heilen</span>
              <small>{s.aktion ? 'schon genutzt' : 'Nachbarfeld oder selbst'}</small>
            </button>
          ) : null}
          <button className={modus === 'skills' ? 'on' : ''} disabled={s.aktion || !meineSkills.length} onClick={() => setModus('skills')}>
            <span data-test="modus-skills">✨ Skills</span>
            <small>{!meineSkills.length ? 'noch keine' : s.aktion ? 'schon genutzt' : `${meineSkills.length} bereit`}</small>
          </button>
        </div>
      ) : null}
      {ichDran && aktiv && modus === 'skills' ? (
        <div className="skillwahl kampf-skills" data-test="kampf-skills">
          {meineSkills.map((k) => {
            const geht = skillMoeglich(s, aktiv, k);
            return (
              <button key={k.id} className={`row ${skillId === k.id ? 'aktiv' : ''}`} disabled={!geht} onClick={() => setSkillId(k.id)} data-test={`kampf-skill-${k.id}`}>
                <b>{k.name}</b>
                <small className="muted">{geht ? '' : `${skillMana(aktiv, k) ? 'zu wenig Mana' : 'schon eingesetzt'} · `}{skillWerte(k)}</small>
              </button>
            );
          })}
        </div>
      ) : null}
      {ichDran && aktiv ? (
        <p className="muted klein modus-hinweis" data-test="modus-hinweis">
          {modus === 'bewegen'
            ? alleFelder.size
              ? 'Tippe auf ein grünes Feld, um dorthin zu gehen.'
              : 'Keine Bewegung mehr übrig.'
            : modus === 'angreifen'
              ? alleZiele.size
                ? `Tippe auf ein rot markiertes Ziel: ${s.teilnehmer
                    .filter((t) => alleZiele.has(t.id))
                    .map((t) => `${t.name} ${trefferChance(aktiv, t)} %`)
                    .join(', ')}`
                : 'Kein Gegner in Reichweite. Erst näher herangehen.'
              : modus === 'skills'
                ? !skill
                  ? 'Wähle einen Skill.'
                  : skillZiele.size
                    ? skill.wirkung.typ === 'angriff'
                      ? `${skill.name}: Tippe auf ein Ziel: ${s.teilnehmer
                          .filter((t) => skillZiele.has(t.id))
                          .map((t) => `${t.name} ${trefferChance(aktiv, t, skillAngriff(aktiv, skill))} %`)
                          .join(', ')}`
                      : skill.wirkung.typ !== 'passiv' && skill.wirkung.alle
                        ? `${skill.name} wirkt auf alle markierten Figuren. Tippe auf eine davon.`
                        : `${skill.name}: Tippe auf eine markierte Figur.`
                    : 'Kein passendes Ziel in Reichweite.'
                : alleHeil.size
                  ? 'Tippe auf eine markierte Figur, um sie zu heilen.'
                  : 'Niemand in Reichweite braucht Heilung.'}
        </p>
      ) : null}

      <div className="karte-rahmen">
        <div className={`karte boden-${s.karte.boden ?? 'erde'} ${hintergrundDa ? 'mit-bild' : ''}`}
          style={{ gridTemplateColumns: `repeat(${s.karte.breite}, var(--zelle))`, ...(hintergrundDa ? { backgroundImage: `url(${hintergrund})` } : {}) }} data-test="karte">
          {Array.from({ length: s.karte.hoehe }, (_, y) =>
            Array.from({ length: s.karte.breite }, (_, x) => {
              const f = feld(s.karte, x, y)!;
              const hier = s.teilnehmer.filter((t) => t.x === x && t.y === y).sort((a, b) => Number(lebt(b)) - Number(lebt(a)))[0];
              const gruen = felder.has(`${x},${y}`);
              const ziel = hier && (zielIds.has(hier.id) || heilIds.has(hier.id));
              const inReichweite = reichweite > 0 && aktiv && abstand(aktiv, { x, y }) <= reichweite && !(aktiv.x === x && aktiv.y === y);
              return (
                <button
                  key={`${x},${y}`}
                  className={`zelle f${'.,#~k'.indexOf(f)} v${feldVariante(x, y)} ${gruen ? 'gruen' : ''} ${inReichweite ? 'reichweite' : ''} ${ziel ? 'ziel' : ''} ${hier && hier.id === aktiv?.id && !s.ende ? 'aktiv' : ''} ${hier && hier.id === auswahl ? 'gewaehlt' : ''}`}
                  data-test={gruen ? 'feld-gruen' : hier ? (ziel ? `ziel-${hier.id}` : `token-${hier.id}`) : undefined}
                  title={FELD_NAME[f]}
                  onClick={() => tippe(x, y)}
                >
                  {hier ? <Token t={hier} chars={chars} /> : null}
                  {hier && lebt(hier) && hier.zustaende?.length ? <span className="zustand-zeichen">{[...new Set(hier.zustaende.map(zustandSymbol))].slice(0, 2).join('')}</span> : null}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {s.letzterAngriff ? <AngriffWuerfe a={s.letzterAngriff} /> : null}

      {dialog && aktiv ? (
        <WurfDialog
          d={dialog}
          aktiv={aktiv}
          chance={dialog.art === 'angriff' ? trefferChance(aktiv, dialog.ziel, angriffWerte(aktiv, dialog.sk)) : undefined}
          onW20={() => angriffW20(aktiv, dialog.ziel, dialog.sk)}
          trifft={(w) => angriffTrifft(aktiv, dialog.ziel, dialog.sk, w)}
          onSchaden={() => schadenWurf(aktiv, dialog.ziel, dialog.sk)}
          abschliessen={(w, d) => angriffAbschliessen(aktiv, dialog.ziel, dialog.sk, w, d)}
          onHeilen={() => heilWurf(aktiv, dialog.ziel, dialog.sk)}
          heilenAbschliessen={(w) => heilenAbschliessen(aktiv, dialog.ziel, dialog.sk, w)}
          schadenWuerfel={dialog.art === 'angriff' ? angriffWerte(aktiv, dialog.sk).wuerfel : undefined}
          onFertig={() => setDialog(null)}
        />
      ) : null}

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
              {gewaehlt.zustaende?.length ? (
                <small className="zustaende" data-test="zustaende">
                  {gewaehlt.zustaende.map((z) => (
                    <span key={z.name}>
                      {zustandSymbol(z)} {z.name}
                      {zustandText(z) ? `: ${zustandText(z)}` : ''} (noch {z.runden})
                    </span>
                  ))}
                </small>
              ) : null}
            </div>
          </div>
          <div className="knopfreihe">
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
        <p className="muted klein">Tippe auf eine Figur für Details.</p>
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

/** Letzter Angriff mit beiden Würfeln: links der W20 (Treffer?), rechts der Waffenwürfel (Schaden). */
function AngriffWuerfe({ a }: { a: LetzterAngriff }) {
  return (
    <div className="angriff-wuerfe" data-test="angriff-wuerfe">
      <small className="muted">
        Letzter Angriff: {a.wer} → {a.ziel} ({a.mit})
      </small>
      <div className="schritt">
        <span className={`wurfzahl ${a.treffer ? 'erfolg' : 'misserfolg'}`}>{a.wurf}</span>
        <span>
          <b>1. Treffer?</b> W20: {a.wurf}
          {a.bonus ? ` + ${a.bonus} = ${a.gesamt}` : ''} gegen Verteidigung {a.verteidigung} → <b>{a.kritisch ? 'kritischer Treffer' : a.treffer ? 'Treffer' : 'verfehlt'}</b>
        </span>
      </div>
      {a.treffer ? (
        <div className="schritt">
          <span className="wurfzahl">{a.schadenWurf}</span>
          <span>
            <b>2. Schaden</b> {a.rechnung} → <b>−{a.schaden} Leben</b>
            {a.weitere ? <><br />Umkreis: {a.weitere}</> : null}
          </span>
        </div>
      ) : null}
    </div>
  );
}

interface WurfDialogDaten {
  art: 'angriff' | 'heilen';
  ziel: Teilnehmer;
  sk?: Skill;
}

/**
 * Manuelles Würfeln im Kampf: Der Spieler tippt selbst auf den Würfel (erst W20, bei Treffer den Schaden).
 * Nach dem ersten Wurf lässt sich das Fenster nicht mehr abbrechen, damit niemand neu würfelt.
 */
function WurfDialog(p: {
  d: WurfDialogDaten;
  aktiv: Teilnehmer;
  chance?: number;
  schadenWuerfel?: string;
  onW20: () => Wurf;
  trifft: (w: Wurf) => boolean;
  onSchaden: () => Wurf;
  abschliessen: (w: Wurf, d?: Wurf) => { treffer: boolean; kritisch: boolean; schaden: number; gesamt: number; rechnung: string };
  onHeilen: () => Wurf;
  heilenAbschliessen: (w: Wurf) => number;
  onFertig: () => void;
}) {
  const [w20, setW20] = useState<Wurf | null>(null);
  const [text, setText] = useState('');
  const [fertig, setFertig] = useState(false);
  const titel = p.d.art === 'angriff' ? `${p.d.sk?.name ?? p.aktiv.angriff.name} auf ${p.d.ziel.name}` : `${p.d.sk?.name ?? 'Heilen'}: ${p.d.ziel.name}`;

  function ersterWurf() {
    if (p.d.art === 'heilen') {
      const w = p.onHeilen();
      setW20(w);
      setText(`+${p.heilenAbschliessen(w)} Leben`);
      setFertig(true);
      return;
    }
    const w = p.onW20();
    setW20(w);
    if (!p.trifft(w)) {
      const r = p.abschliessen(w);
      setText(`Verfehlt (${r.gesamt})`);
      setFertig(true);
    } else setText(w.ergebnis === 20 ? 'Kritischer Treffer! Jetzt Schaden würfeln.' : 'Treffer! Jetzt Schaden würfeln.');
  }
  function schaden() {
    if (!w20) return;
    const d = p.onSchaden();
    const r = p.abschliessen(w20, d);
    setText(`${r.kritisch ? 'Kritisch! ' : ''}${r.rechnung} → −${r.schaden} Leben`);
    setFertig(true);
  }

  return (
    <div className="sheet-bg" onClick={() => (!w20 ? p.onFertig() : undefined)}>
      <div className="sheet wurf-dialog" onClick={(e) => e.stopPropagation()} data-test="wurf-dialog">
        <div className="grab" />
        <h2>{titel}</h2>
        {p.chance !== undefined && !w20 ? <p className="muted">Trefferchance {p.chance} %</p> : null}
        <div className="wuerfel-anzeige">{w20 ? w20.ergebnis : '?'}</div>
        {text ? <p className="mitte" data-test="wurf-dialog-text"><b>{text}</b></p> : null}
        {!w20 ? (
          <Button block onClick={ersterWurf}>
            <span data-test="dialog-wuerfeln">🎲 {p.d.art === 'heilen' ? 'Heilung würfeln' : 'W20 würfeln'}</span>
          </Button>
        ) : !fertig ? (
          <Button block onClick={schaden}>
            <span data-test="dialog-schaden">🎲 Schaden würfeln ({p.schadenWuerfel})</span>
          </Button>
        ) : (
          <Button block kind="secondary" onClick={p.onFertig}>
            <span data-test="dialog-ok">OK</span>
          </Button>
        )}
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
