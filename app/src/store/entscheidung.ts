import type { Mission, Option, Szene } from '../data/missionen/typen';
import { itemSuchen } from '../data/items';
import { belohnungErstellen, type BelohnungEingabe } from '../lib/belohnung';
import { merkerSetzen } from '../lib/mission';
import { erzaehlen, neuerSpielstand } from '../lib/spielstand';
import type { Charakter } from '../lib/typen';
import { abgeleitet, gesamtWerte } from '../lib/werte';
import { folgeAnwenden, lebenAendern } from './folgen';
import { holeKampf, kampfAktion } from './kampf';
import { belohnungVergeben, holeSpiel, spielAendern } from './spiel';
import { charakterSpeichern, holeStand, neueId } from './store';

/** Im Testmodus trifft es nur Testspieler, sonst nur echte Figuren (damit ein Test nie echte Charaktere verändert). */
export function gruppeFuer(liste: Charakter[], testmodus: boolean): Charakter[] {
  return testmodus && liste.some((c) => c.istTest) ? liste.filter((c) => c.istTest) : liste.filter((c) => !c.istTest);
}

function geben(c: Charakter, e: BelohnungEingabe) {
  belohnungVergeben(c.id, belohnungErstellen(e, neueId(), holeStand().geraet.id), (neu) => charakterSpeichern(neu));
}

/** Kurztext der Wirkung für jede Figur, z. B. „+10 EP · +5 Leben · 🎁 Heiltrank“. */
export function optionWirkung(o: Pick<Option, 'ep' | 'heilen' | 'gegenstaende'>): string {
  return [o.ep ? `+${o.ep} EP` : '', o.heilen ? (o.heilen >= 99 ? 'voll geheilt' : `+${o.heilen} Leben`) : '', ...(o.gegenstaende ?? []).map((g) => `🎁 ${itemSuchen(g)?.name ?? g}`)].filter(Boolean).join(' · ');
}

/** Entscheidung der Gruppe übernehmen: Merker, Erzähltext und die festgelegten Folgen für alle. */
export function optionAnwenden(szene: Szene, o: Option, gruppe: Charakter[]) {
  if (holeSpiel().spielstand?.merker?.includes(o.merker)) return;
  const von = holeStand().geraet.id;
  const wirkung = optionWirkung(o);
  spielAendern((s) => (s ? erzaehlen(merkerSetzen(s, o.merker, von), `${o.ergebnis}${wirkung ? `\n(${wirkung})` : ''}`, [], von, neueId()) : s));
  for (const c of gruppe) {
    if (o.heilen) {
      const max = abgeleitet(c, gesamtWerte(c)).leben;
      lebenAendern(c.id, Math.min(o.heilen, max - Math.min(c.leben ?? max, max)), szene.titel);
    }
    if (o.ep) geben(c, { art: 'ep', wert: o.ep, grund: szene.titel });
    for (const g of o.gegenstaende ?? []) geben(c, { art: 'gegenstand', gegenstand: g, grund: szene.titel });
  }
  for (const f of o.folgen ?? []) folgeAnwenden(f, gruppe.map((c) => c.id), szene.titel);
}

/** Mission (neu) starten: laufende Kämpfe und Minispiele beenden, alte Wünsche erledigen, auf Wunsch alle Charaktere auf Level 1. */
export function missionStarten(m: Mission, gruppe: Charakter[], aufAnfang: boolean) {
  const { stand, spezial } = holeKampf();
  if (stand && !stand.ende) kampfAktion({ art: 'ende', kampfId: stand.kampfId, ergebnis: 'flucht', ep: 0 });
  if (spezial && !spezial.ende) kampfAktion({ art: 'spEnde', kampfId: spezial.id, ergebnis: 'abgebrochen' });
  const { geraet } = holeStand();
  const erledigt = holeSpiel().wuensche.map((w) => w.id);
  spielAendern(() => ({ ...neuerSpielstand(m, geraet.id, neueId, new Date(), geraet.testmodus), erledigt }));
  if (aufAnfang) for (const c of gruppe) geben(holeStand().daten.charaktere.find((x) => x.id === c.id) ?? c, { art: 'neustart', grund: `Mission: ${m.titel}` });
}
