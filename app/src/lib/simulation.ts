import { GEGNER_WERTE } from '../data/gegner';
import { KLASSEN } from '../data/klassen';
import { klassenSkills, skillNachId, type Skill } from '../data/skills';
import type { Entscheidung, Mission, Szene } from '../data/missionen/typen';
import { szeneNachId } from '../data/missionen';
import {
  abstand,
  angriffAuswerten,
  aufstellen,
  erreichbar,
  heilMenge,
  karteErzeugen,
  lebenNachKampf,
  lebt,
  reihenfolgeBestimmen,
  skillAngriff,
  skillHeilMenge,
  flaechenSchaden,
  flaechenZiele,
  nachTreffer,
  skillMana,
  unterstuetzungsZiele,
  zugBeginn,
  zustandGeben,
  type AngriffWerte,
  type Boden,
  type KampfEreignis,
  type Karte,
  type Teilnehmer,
} from './kampf';
import { kampfGruppen, probeSchwierigkeit, wahlPasst } from './mission';
import { rennPunkte, spezialAufbauen } from './spezial';
import type { Charakter, KlasseId, WuerfelArt } from './typen';
import { abgeleitet, epGutschrift, gesamtWerte, punktAendern, punkteUebrig, schnellanlage, stufe } from './werte';
import { probeAuswerten, seiten } from './wuerfel';

// Spielt Kämpfe und ganze Missionen automatisch durch, um Zahlen und Verzweigungen zu prüfen (Tests, scripts/simulation.test.ts).
// Die Figuren spielen vernünftig, aber nicht schlau: keine Umgebung, keine Absprachen, keine Hilfe der Spielleitung.

type Zufall = () => number;
const wuerfel = (z: Zufall, art: WuerfelArt) => 1 + Math.floor(z() * seiten(art));
const wahl = <T>(z: Zufall, l: T[]): T => l[Math.floor(z() * l.length)];

/** Zufälliger fertiger Held, Punkte auf die Haupt-Stats. */
export function simHeld(id: string, z: Zufall, klasse?: KlasseId): Charakter {
  const leer: Charakter = { id, name: id, geaendert: '', geaendertVon: '', istTest: true, level: 1, ep: 0, missionen: [], punkte: {} };
  for (let i = 0; i < 200; i++) {
    const c = schnellanlage(leer, z);
    if (!klasse || c.klasse === klasse) return c;
  }
  throw new Error('Klasse nicht gewürfelt');
}

/** Punkte und Skills nach einem Aufstieg verteilen. */
export function simAufstieg(c: Charakter): Charakter {
  const haupt = KLASSEN.find((k) => k.id === c.klasse)!.haupt;
  let neu = c;
  const reihe = [...haupt, 'ausdauer' as const];
  for (let i = 0; punkteUebrig(neu) > 0 && i < 100; i++) neu = punktAendern(neu, reihe[i % reihe.length], 1);
  const lv = stufe(neu);
  const offen = klassenSkills(c.klasse).filter((s) => s.abLevel <= lv && !neu.skills?.includes(s.id));
  // reihum durch die Liste, damit in vielen Läufen alle Skills vorkommen
  let n = neu.id.length + (neu.punkte?.ausdauer ?? 0) + lv + (neu.volk?.length ?? 0);
  while ((neu.skills?.length ?? 0) < lv - 1 && offen.length) neu = { ...neu, skills: [...(neu.skills ?? []), offen.splice(n++ % offen.length, 1)[0].id] };
  return neu;
}

export interface KampfErgebnis {
  sieg: boolean;
  runden: number;
  teilnehmer: Teilnehmer[];
  ereignisse: KampfEreignis[];
}

/** Ein Kampf bis zum Ende (höchstens 40 Runden). Liefert auch das Ereignis-Log, wie es die App schreiben würde. */
export function kampfSimulieren(karte: Karte, start: Teilnehmer[], z: Zufall): KampfErgebnis {
  const t: Teilnehmer[] = start.map((x) => ({ ...x, zustaende: [] }));
  const { reihenfolge, wuerfe } = reihenfolgeBestimmen(t, () => wuerfel(z, 'W6'));
  let n = 0;
  const ereignisse: KampfEreignis[] = [];
  const log = (e: Record<string, unknown>) => ereignisse.push({ id: `s${n}`, zeit: String(n++).padStart(6, '0'), kampfId: 'sim', von: 'sim', ...e } as KampfEreignis);
  log({ art: 'start', titel: 'Simulation', karte, teilnehmer: start, reihenfolge, initiative: wuerfe });
  const genutzt = new Set<string>();
  const nachladen: Record<string, number> = {};
  const vorbei = () => !t.some((x) => x.art === 'gegner' && lebt(x)) || !t.some((x) => x.art === 'spieler' && lebt(x));

  let runde = 1;
  for (; runde <= 40 && !vorbei(); runde++) {
    for (const id of reihenfolge) {
      const a = t.find((x) => x.id === id)!;
      if (!lebt(a)) continue;
      if (vorbei()) break;
      const b = zugBeginn(a);
      if (!lebt(a) || b.aussetzen) continue;
      zug(a);
      if (!vorbei()) log({ art: 'zugEnde', wer: a.id });
    }
  }

  function zug(a: Teilnehmer) {
    const besetzt = t.filter((x) => x.id !== a.id && lebt(x));
    const felder = [{ x: a.x, y: a.y, c: 0 }, ...[...erreichbar(karte, a, a.bewegung, besetzt)].map(([k, c]) => ({ x: Number(k.split(',')[0]), y: Number(k.split(',')[1]), c }))];
    const gehe = (ziel: { x: number; y: number }, rw: number, fern: Teilnehmer[]) => {
      // Feld in Reichweite: Fernkämpfer halten Abstand, Nahkämpfer nehmen den kürzesten Weg
      const passend = felder.filter((f) => abstand(f, ziel) <= rw);
      if (!passend.length) return false;
      const naechster = (f: { x: number; y: number }) => Math.min(...fern.map((g) => abstand(f, g)));
      const f = passend.reduce((p, q) => (rw > 1 ? (naechster(q) > naechster(p) ? q : p) : q.c < p.c ? q : p));
      if (f.x !== a.x || f.y !== a.y) {
        a.x = f.x;
        a.y = f.y;
        log({ art: 'bewegen', wer: a.id, x: f.x, y: f.y });
      }
      return true;
    };
    const feinde = t.filter((x) => x.art !== a.art && lebt(x));
    const skills = (a.skills ?? []).map(skillNachId).filter((s): s is Skill => !!s && s.wirkung.typ !== 'passiv');
    const frei = (s: Skill) => s.wirkung.typ !== 'passiv' && (skillMana(a, s) > 0 ? (a.mana ?? 0) >= skillMana(a, s) : !genutzt.has(`${a.id}:${s.id}`));
    const verbrauchen = (s: Skill) => {
      if (s.wirkung.typ === 'passiv') return;
      if (skillMana(a, s) > 0) a.mana = (a.mana ?? 0) - skillMana(a, s);
      else genutzt.add(`${a.id}:${s.id}`);
    };

    // Heilen, wenn jemand unter 40 % ist
    const verletzt = t.filter((x) => x.art === a.art && x.leben < x.lebenMax * 0.4).sort((p, q) => p.leben - q.leben);
    for (const v of verletzt) {
      const s = skills.find((k) => k.wirkung.typ === 'heilen' && frei(k));
      const rw = s && s.wirkung.typ === 'heilen' ? s.wirkung.reichweite : a.heilt ? 1 : 0;
      if (!rw || !(v.id === a.id || gehe(v, rw, feinde))) continue;
      const w = wuerfel(z, s && s.wirkung.typ === 'heilen' ? s.wirkung.wuerfel : 'W6');
      const menge = s ? skillHeilMenge(a, s, w) : heilMenge(a, w);
      if (s) verbrauchen(s);
      for (const h of s ? unterstuetzungsZiele({ teilnehmer: t }, a, v, s) : [v]) h.leben = Math.min(h.lebenMax, h.leben + menge);
      log({ art: 'heilen', wer: a.id, ziel: v.id, wurf: w, menge, skill: s?.id });
      return;
    }

    // Stärken, wenn es gleich losgeht und noch niemand gestärkt ist
    const nah = Math.min(...feinde.map((g) => abstand(a, g)));
    for (const s of skills) {
      if (s.wirkung.typ !== 'staerken' || !frei(s) || nah > 5) continue;
      const w = s.wirkung;
      const wen = t.filter((x) => x.art === a.art && lebt(x) && abstand(a, x) <= w.reichweite);
      if (wen.some((x) => x.zustaende?.some((y) => y.name === w.zustand.name)) || (w.alle && wen.length < 2)) continue;
      // einzelne Figur: wer am nächsten am Gegner steht
      const ziel = wen.reduce((p, q) => (Math.min(...feinde.map((g) => abstand(q, g))) < Math.min(...feinde.map((g) => abstand(p, g))) ? q : p));
      for (const x of unterstuetzungsZiele({ teilnehmer: t }, a, ziel, s)) zustandGeben(x, w.zustand);
      verbrauchen(s);
      log({ art: 'staerken', wer: a.id, ziel: ziel.id, skill: s.id });
      return;
    }

    // Angreifen: stärkster verfügbarer Angriff auf das schwächste erreichbare Ziel (Gegner: auf das nächste)
    const angriffe: { ang: AngriffWerte; skill?: Skill }[] = [
      ...skills.filter((s) => s.wirkung.typ === 'angriff' && frei(s)).map((s) => ({ ang: skillAngriff(a, s)!, skill: s })),
      ...(a.angriff.nachladen && (nachladen[a.id] ?? 0) >= runde ? [] : [{ ang: a.angriff }]),
    ];
    // Fläche lohnt sich nur, wenn mehrere Gegner da sind; Aussetzen und Gift zählen wie zusätzlicher Schaden
    const wert = ({ ang, skill: k }: { ang: AngriffWerte; skill?: Skill }) => {
      const d = (seiten(ang.wuerfel) + 1) / 2 + ang.schadenBonus;
      const w = k?.wirkung.typ === 'angriff' ? k.wirkung : undefined;
      return d + (w?.flaeche && feinde.length > 2 ? d * 0.6 : 0) + (w?.zustand?.aussetzen ? 4 : 0) + (w?.zustand?.gift ?? 0) * 2;
    };
    angriffe.sort((p, q) => wert(q) - wert(p));
    const ziele = [...feinde].sort((p, q) => (a.art === 'gegner' ? abstand(a, p) - abstand(a, q) || p.leben - q.leben : p.leben - q.leben));
    for (const { ang, skill } of angriffe) {
      const ziel = ziele.find((g) => felder.some((f) => abstand(f, g) <= ang.reichweite));
      if (!ziel) continue;
      gehe(ziel, ang.reichweite, feinde);
      const w = wuerfel(z, 'W20');
      const treffer = angriffAuswerten(a, ziel, w, 0, ang).treffer;
      const d = treffer ? wuerfel(z, ang.wuerfel) : 0;
      const r = angriffAuswerten(a, ziel, w, d, ang);
      if (skill) verbrauchen(skill);
      else if (ang.nachladen) nachladen[a.id] = runde + 1;
      const weitere = skill && treffer ? flaechenSchaden({ teilnehmer: t }, a, ziel, skill, d) : [];
      const nachbarn = skill && treffer ? flaechenZiele({ teilnehmer: t }, a, ziel, skill) : [];
      ziel.leben = Math.max(0, ziel.leben - r.schaden);
      for (const g of nachbarn) g.leben = Math.max(0, g.leben - (weitere.find((x) => x.ziel === g.id)?.schaden ?? 0));
      if (skill && treffer) nachTreffer(a, [ziel, ...nachbarn], skill, r.schaden);
      log({ art: 'angriff', wer: a.id, ziel: ziel.id, wurf: w, gesamt: r.gesamt, treffer: r.treffer, kritisch: r.kritisch, schadenWurf: d, schaden: r.schaden, skill: skill?.id, weitere });
      return;
    }
    // Niemand erreichbar: näher heran
    const g = ziele.reduce((p, q) => (abstand(a, q) < abstand(a, p) ? q : p));
    const f = felder.reduce((p, q) => (abstand(q, g) < abstand(p, g) ? q : p));
    if (f.x !== a.x || f.y !== a.y) {
      a.x = f.x;
      a.y = f.y;
      log({ art: 'bewegen', wer: a.id, x: f.x, y: f.y });
    }
  }
  return { sieg: !t.some((x) => x.art === 'gegner' && lebt(x)), runden: runde - 1, teilnehmer: t, ereignisse };
}

/** Kampf einer Szene mit diesen Helden. */
export function szenenKampf(szene: Szene, helden: Charakter[], merker: string[], z: Zufall): KampfErgebnis {
  const karte = karteErzeugen(Math.floor(z() * 1e9), szene.boden === 'schnee' ? 'schnee' : 'normal', 8, 10, szene.boden as Boden);
  return kampfSimulieren(karte, aufstellen(karte, helden, kampfGruppen(szene, merker, helden.length)), z);
}

export interface MissionsLauf {
  weg: string[];
  merker: string[];
  kaempfe: { szene: string; sieg: boolean; runden: number; level: number; amBoden: number }[];
  /** Level der Gruppe beim Betreten jeder Szene */
  level: Record<string, number>;
  helden: Charakter[];
}

/** Ganze Mission: Zufällige Entscheidungen, Proben, Minispiele (vereinfacht), Kämpfe mit durchgehendem Leben und Aufstiegen. */
export function missionSimulieren(m: Mission, anzahl: number, z: Zufall, vorgabe: string[] = []): MissionsLauf {
  let helden = Array.from({ length: anzahl }, (_, i) => simHeld(`h${i}`, z));
  const lauf: MissionsLauf = { weg: [], merker: [], kaempfe: [], level: {}, helden };
  const max = (c: Charakter) => abgeleitet(c, gesamtWerte(c)).leben;
  const jetzt = (c: Charakter) => Math.min(c.leben ?? max(c), max(c));
  const leben = (c: Charakter, d: number) => ({ ...c, leben: Math.max(1, Math.min(max(c), jetzt(c) + d)) });
  const alle = (f: (c: Charakter) => Charakter) => (helden = helden.map(f));
  const ep = (n = 0) => alle((c) => simAufstieg({ ...c, ep: c.ep + epGutschrift(c.volk, n) }));
  const entscheiden = (e: Entscheidung) => e.optionen.find((o) => vorgabe.includes(o.merker)) ?? wahl(z, e.optionen);

  let szene: Szene | undefined = szeneNachId(m, m.startSzene);
  while (szene) {
    const s: Szene = szene;
    if (lauf.weg.length > 60) throw new Error('Mission endet nicht');
    lauf.weg.push(s.id);
    lauf.level[s.id] = stufe(helden[0]);
    // Heiler einmal pro Szene, außerhalb des Kampfes
    for (const h of helden.filter((c) => c.klasse === 'heiler')) {
      const v = [...helden].sort((a, b) => jetzt(a) / max(a) - jetzt(b) / max(b))[0];
      const plus = wuerfel(z, 'W6') + Math.floor(gesamtWerte(h).glauben / 3);
      alle((c) => (c.id === v.id ? leben(c, plus) : c));
    }
    for (const e of s.entscheidungen ?? []) {
      const o = entscheiden(e);
      lauf.merker.push(o.merker);
      if (o.ep) ep(o.ep);
      if (o.heilen) alle((c) => leben(c, o.heilen!));
      for (const f of o.folgen ?? []) alle((c) => leben(c, -(f.leben ?? 0)));
      const trank = o.gegenstaende?.reduce((n, g) => n + (g === 'Quellwasser' ? 10 : g === 'Heiltrank' ? 8 : 0), 0);
      if (trank) alle((c) => leben(c, trank));
    }
    // Jede Probe würfelt eine zufällige Figur
    const gelungen = (s.proben ?? []).map((p) => {
      const c = wahl(z, helden);
      const r = probeAuswerten(wuerfel(z, 'W20'), { stat: p.stat, statWert: gesamtWerte(c)[p.stat], schwierigkeit: probeSchwierigkeit(p, lauf.merker).wert });
      if (!r.erfolg) for (const f of p.folgen ?? []) alle((x) => (x.id === c.id ? leben(x, -(f.leben ?? 0)) : x));
      return r.erfolg;
    });
    if (s.spezial?.typ === 'rennen') rennen(s);
    // Labyrinth und Rätsel vereinfacht: Schaden bzw. Erfolg wie in der Praxis zu erwarten
    if (s.spezial?.typ === 'labyrinth') for (let i = 0; i < 2; i++) { const id = wahl(z, helden).id; alle((c) => (c.id === id ? leben(c, -wuerfel(z, 'W6')) : c)); }
    if (s.spezial?.typ === 'raetsel' && z() < 0.35) alle((c) => leben(c, -(s.spezial!.folgen?.[0].leben ?? 0)));
    if (s.typ === 'kampf') {
      const r = szenenKampf(s, helden, lauf.merker, z);
      lauf.kaempfe.push({ szene: s.id, sieg: r.sieg, runden: r.runden, level: stufe(helden[0]), amBoden: r.teilnehmer.filter((t) => t.art === 'spieler' && !lebt(t)).length });
      alle((c) => ({ ...c, leben: r.sieg ? lebenNachKampf(r as never, c.id) : 5 }));
      if (r.sieg) ep(kampfEp(s, lauf.merker, helden.length));
    }
    const moeglich = s.wahl?.filter((w) => wahlPasst(w, lauf.merker)) ?? [];
    let ziel: string | undefined = s.folgeszenen[0];
    if (moeglich.length) {
      // „gelingt / misslingt“ hängt an den Proben, sonst frei
      const gelingt = moeglich.find((w) => /gelingt|klappt/.test(w.text));
      const w = moeglich.find((x) => (x.merker && vorgabe.includes(x.merker)) || vorgabe.includes(x.ziel)) ?? (gelingt ? (gelungen.some(Boolean) ? gelingt : moeglich.find((x) => x !== gelingt)!) : wahl(z, moeglich));
      ziel = w.ziel;
      if (w.merker) lauf.merker.push(w.merker);
      if (gelingt && w === gelingt) ep(s.belohnung?.ep);
    } else ep(s.belohnung?.ep);
    szene = ziel ? szeneNachId(m, ziel) : undefined;
  }
  lauf.helden = helden;
  return lauf;

  function rennen(s: Szene) {
    const a = spezialAufbauen(s.spezial!, helden, z);
    if (a.typ !== 'rennen') return;
    const punkte: Record<string, number> = {};
    let hinten = 0;
    for (let r = 1; r < 40 && a.figuren.some((f) => (punkte[f.id] ?? 0) < a.ziel); r++) {
      for (const f of a.figuren) punkte[f.id] = (punkte[f.id] ?? 0) + rennPunkte(f, wuerfel(z, 'W20'), r === 2 ? wuerfel(z, 'W6') : undefined);
      if (!a.verfolger || r < a.verfolger.ab) continue;
      hinten += wuerfel(z, 'W20') + a.verfolger.bonus;
      const d = wuerfel(z, a.verfolger.schaden);
      for (const f of a.figuren) if (punkte[f.id] < a.ziel && punkte[f.id] <= hinten) alle((c) => (c.id === f.id ? leben(c, -d) : c));
    }
  }
}

/** EP für jeden bei Sieg. */
export function kampfEp(s: Szene, merker: string[], spieler: number): number {
  return kampfGruppen(s, merker, spieler).reduce((n, g) => n + g.anzahl * GEGNER_WERTE[g.gegner].ep, 0);
}
