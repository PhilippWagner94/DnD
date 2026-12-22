import type { Element, KlasseId, StatId, WuerfelArt } from '../lib/typen';
import { ELEMENTE, STATS } from './balance';

// Klassen-Skills (KONZEPT Abschnitt 10, ausgebaut in 0.14.0). Jede Klasse hat einen Start-Skill ab Level 1 (`start`), dazu wählt
// der Spieler bei jedem Aufstieg einen aus der Liste, soweit das Level reicht. Aktive Skills kosten im Kampf Mana;
// ohne Mana gehen sie einmal pro Kampf. Zahlen mit lib/simulation.ts abgestimmt (SIM=1, siehe simulation.test.ts).

/** Zeitweise Veränderung im Kampf. Werte gelten für `runden` eigene Züge; Gift wirkt zu Beginn jedes eigenen Zuges. */
export interface Zustand {
  name: string;
  runden: number;
  treffer?: number;
  schaden?: number;
  verteidigung?: number;
  ruestung?: number;
  bewegung?: number;
  /** Schaden je Runde */
  gift?: number;
  /** setzt so viele Züge aus (danach kurz immun) */
  aussetzen?: true;
}

export type SkillWirkung =
  | {
      typ: 'angriff';
      wuerfel: WuerfelArt;
      bonus: number;
      stat: StatId;
      reichweite: number;
      schadensart: Element;
      element?: Element;
      mana: number;
      /** Bonus auf den Trefferwurf */
      treffer?: number;
      /** trifft auch Gegner in diesem Umkreis ums Ziel, mit halbem Schaden */
      flaeche?: number;
      /** bei Treffer, auch bei allen in der Fläche */
      zustand?: Zustand;
      /** heilt den Angreifer um den halben Schaden am Ziel */
      raub?: true;
    }
  | { typ: 'heilen'; wuerfel: WuerfelArt; bonus: number; stat: StatId; reichweite: number; mana: number; /** alle Verbündeten in Reichweite */ alle?: true }
  | { typ: 'staerken'; reichweite: number; mana: number; zustand: Zustand; /** alle Verbündeten in Reichweite, sonst einer */ alle?: true }
  | {
      typ: 'passiv';
      werte?: Partial<Record<StatId, number>>;
      ruestung?: number;
      bewegung?: number;
      leben?: number;
      mana?: number;
      verteidigung?: number;
      treffer?: number;
      schaden?: number;
      /** nur für Fernkampf- und Magiewaffen */
      reichweite?: number;
    };

export interface Skill {
  id: string;
  klasse: KlasseId;
  name: string;
  abLevel: number;
  beschreibung: string;
  wirkung: SkillWirkung;
  /** jeder dieser Klasse hat ihn von Anfang an */
  start?: true;
}

const S = (klasse: KlasseId, liste: Omit<Skill, 'klasse'>[]): Skill[] => liste.map((s) => ({ ...s, klasse }));

export const SKILLS: Skill[] = [
  ...S('krieger', [
    { id: 'schildstoss', name: 'Schildstoß', start: true, abLevel: 1, beschreibung: 'Rammt den Gegner um: Er setzt seinen nächsten Zug aus.', wirkung: { typ: 'angriff', wuerfel: 'W4', bonus: 0, stat: 'staerke', reichweite: 1, schadensart: 'schlag', mana: 0, zustand: { name: 'Betäubt', runden: 1, aussetzen: true } } },
    { id: 'wuchtschlag', name: 'Wuchtschlag', abLevel: 2, beschreibung: 'Schwerer Hieb, ignoriert Rüstung.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'staerke', reichweite: 1, schadensart: 'schlag', mana: 0 } },
    { id: 'standhaft', name: 'Standhaft', abLevel: 2, beschreibung: 'Du steckst mehr ein.', wirkung: { typ: 'passiv', ruestung: 1, leben: 5 } },
    { id: 'kampfruf', name: 'Kampfruf', abLevel: 2, beschreibung: 'Dein Ruf treibt alle in der Nähe an.', wirkung: { typ: 'staerken', reichweite: 3, mana: 0, alle: true, zustand: { name: 'Angefeuert', runden: 2, treffer: 2, schaden: 1 } } },
    { id: 'wirbelklinge', name: 'Wirbelklinge', abLevel: 3, beschreibung: 'Ein Rundumschlag, der auch die Gegner daneben trifft.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'staerke', reichweite: 1, schadensart: 'schnitt', mana: 0, flaeche: 1 } },
    { id: 'schildwall', name: 'Schildwall', abLevel: 3, beschreibung: 'Alle neben dir rücken hinter deinem Schild zusammen.', wirkung: { typ: 'staerken', reichweite: 1, mana: 0, alle: true, zustand: { name: 'Schildwall', runden: 2, ruestung: 2 } } },
    { id: 'kampfgeist', name: 'Kampfgeist', abLevel: 4, beschreibung: 'Übung macht hart.', wirkung: { typ: 'passiv', werte: { staerke: 1, ausdauer: 1 } } },
    { id: 'unbeugsam', name: 'Unbeugsam', abLevel: 5, beschreibung: 'Du fällst als Letzter.', wirkung: { typ: 'passiv', leben: 8, verteidigung: 1 } },
    { id: 'henkershieb', name: 'Henkershieb', abLevel: 6, beschreibung: 'Ein einziger Schlag mit allem, was du hast.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 8, stat: 'staerke', reichweite: 1, schadensart: 'schlag', mana: 0 } },
  ]),
  ...S('magier', [
    { id: 'funkenschlag', name: 'Funkenschlag', start: true, abLevel: 1, beschreibung: 'Kleine Flammen springen vom Ziel auf die Nachbarn über.', wirkung: { typ: 'angriff', wuerfel: 'W4', bonus: 1, stat: 'intelligenz', reichweite: 4, schadensart: 'magie', element: 'feuer', mana: 5, flaeche: 1 } },
    { id: 'feuerball', name: 'Feuerball', abLevel: 2, beschreibung: 'Explodiert und trifft auch die Gegner daneben.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'feuer', mana: 7, flaeche: 1 } },
    { id: 'eislanze', name: 'Eislanze', abLevel: 2, beschreibung: 'Durchbohrt und lässt die Beine gefrieren.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'intelligenz', reichweite: 5, schadensart: 'stich', element: 'wasser', mana: 4, zustand: { name: 'Vereist', runden: 2, bewegung: -2 } } },
    { id: 'arkaner_schild', name: 'Arkaner Schild', abLevel: 2, beschreibung: 'Eine schimmernde Hülle um dich oder einen Verbündeten.', wirkung: { typ: 'staerken', reichweite: 4, mana: 4, zustand: { name: 'Arkaner Schild', runden: 3, ruestung: 3 } } },
    { id: 'arkanes_wissen', name: 'Arkanes Wissen', abLevel: 3, beschreibung: 'Jahre in Bibliotheken zahlen sich aus.', wirkung: { typ: 'passiv', werte: { intelligenz: 2 } } },
    { id: 'frostnova', name: 'Frostnova', abLevel: 3, beschreibung: 'Eis breitet sich weit um das Ziel aus.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'intelligenz', reichweite: 3, schadensart: 'magie', element: 'wasser', mana: 7, flaeche: 2, zustand: { name: 'Vereist', runden: 2, bewegung: -2 } } },
    { id: 'blitz', name: 'Kettenblitz', abLevel: 4, beschreibung: 'Starker Blitz, der überspringt.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 4, stat: 'intelligenz', reichweite: 6, schadensart: 'magie', element: 'licht', mana: 8, flaeche: 1 } },
    { id: 'manaquelle', name: 'Manaquelle', abLevel: 4, beschreibung: 'Du schöpfst tiefer.', wirkung: { typ: 'passiv', mana: 10 } },
    { id: 'meteor', name: 'Meteor', abLevel: 6, beschreibung: 'Der Himmel fällt. Weiter Umkreis.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 7, stat: 'intelligenz', reichweite: 6, schadensart: 'magie', element: 'feuer', mana: 14, flaeche: 2 } },
  ]),
  ...S('bogenschuetze', [
    { id: 'sicherer_schuss', name: 'Sicherer Schuss', start: true, abLevel: 1, beschreibung: 'In Ruhe gezielt: trifft fast immer.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'geschick', reichweite: 6, schadensart: 'stich', mana: 0, treffer: 5 } },
    { id: 'gezielter_schuss', name: 'Gezielter Schuss', abLevel: 2, beschreibung: 'Genau in die Lücke, mit viel Schaden.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 4, stat: 'geschick', reichweite: 7, schadensart: 'stich', mana: 0 } },
    { id: 'falkenauge', name: 'Falkenauge', abLevel: 2, beschreibung: 'Dir entgeht nichts.', wirkung: { typ: 'passiv', werte: { wahrnehmung: 2 }, treffer: 1 } },
    { id: 'beinschuss', name: 'Beinschuss', abLevel: 2, beschreibung: 'Das Ziel kommt kaum noch vom Fleck und trifft schlechter.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 1, stat: 'geschick', reichweite: 6, schadensart: 'stich', mana: 0, zustand: { name: 'Angeschossen', runden: 3, bewegung: -3, treffer: -2 } } },
    { id: 'giftpfeil', name: 'Giftpfeil', abLevel: 3, beschreibung: 'Das Gift wirkt noch drei Runden nach.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 1, stat: 'geschick', reichweite: 6, schadensart: 'stich', element: 'gift', mana: 0, zustand: { name: 'Vergiftet', runden: 3, gift: 3 } } },
    { id: 'jagdinstinkt', name: 'Jagdinstinkt', abLevel: 3, beschreibung: 'Du schießt weiter und härter.', wirkung: { typ: 'passiv', schaden: 1, reichweite: 1 } },
    { id: 'leichtfuss', name: 'Leichtfuß', abLevel: 4, beschreibung: 'Immer einen Schritt voraus.', wirkung: { typ: 'passiv', bewegung: 1, werte: { geschick: 1 } } },
    { id: 'pfeilhagel', name: 'Pfeilhagel', abLevel: 4, beschreibung: 'Pfeile regnen auf eine ganze Gruppe.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'geschick', reichweite: 6, schadensart: 'stich', mana: 0, flaeche: 2 } },
    { id: 'herzschuss', name: 'Herzschuss', abLevel: 6, beschreibung: 'Ein Schuss, von dem man noch lange erzählt.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 8, stat: 'geschick', reichweite: 8, schadensart: 'stich', mana: 0, treffer: 2 } },
  ]),
  ...S('heiler', [
    { id: 'segnung', name: 'Segnung', start: true, abLevel: 1, beschreibung: 'Ein Verbündeter trifft besser und wird schlechter getroffen.', wirkung: { typ: 'staerken', reichweite: 4, mana: 4, zustand: { name: 'Gesegnet', runden: 3, treffer: 2, schaden: 1, verteidigung: 1 } } },
    { id: 'grosse_heilung', name: 'Große Heilung', abLevel: 2, beschreibung: 'Heilt viel, auch auf Entfernung.', wirkung: { typ: 'heilen', wuerfel: 'W8', bonus: 3, stat: 'glauben', reichweite: 3, mana: 5 } },
    { id: 'heiliges_licht', name: 'Heiliges Licht', abLevel: 2, beschreibung: 'Lichtschaden, stark gegen Dunkles.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'glauben', reichweite: 4, schadensart: 'magie', element: 'licht', mana: 4 } },
    { id: 'schutzgebet', name: 'Schutzgebet', abLevel: 2, beschreibung: 'Ein warmer Schimmer legt sich um alle in der Nähe.', wirkung: { typ: 'staerken', reichweite: 2, mana: 6, alle: true, zustand: { name: 'Behütet', runden: 2, ruestung: 2 } } },
    { id: 'segen', name: 'Fester Glaube', abLevel: 3, beschreibung: 'Nichts bringt dich ins Wanken.', wirkung: { typ: 'passiv', werte: { glauben: 2 } } },
    { id: 'kreis_der_heilung', name: 'Kreis der Heilung', abLevel: 3, beschreibung: 'Heilt alle in der Nähe, dich eingeschlossen.', wirkung: { typ: 'heilen', wuerfel: 'W6', bonus: 1, stat: 'glauben', reichweite: 2, mana: 8, alle: true } },
    { id: 'schutzaura', name: 'Schutzaura', abLevel: 4, beschreibung: 'Schläge gleiten an dir ab.', wirkung: { typ: 'passiv', ruestung: 1, leben: 5 } },
    { id: 'blendendes_licht', name: 'Blendendes Licht', abLevel: 4, beschreibung: 'Das Ziel sieht nichts mehr und setzt aus.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 0, stat: 'glauben', reichweite: 4, schadensart: 'magie', element: 'licht', mana: 7, zustand: { name: 'Geblendet', runden: 1, aussetzen: true } } },
    { id: 'wunder', name: 'Wunder', abLevel: 6, beschreibung: 'Holt jemanden von der Schwelle zurück.', wirkung: { typ: 'heilen', wuerfel: 'W8', bonus: 14, stat: 'glauben', reichweite: 5, mana: 12 } },
  ]),
  ...S('schurke', [
    { id: 'finte', name: 'Finte', start: true, abLevel: 1, beschreibung: 'Täuscht an und sticht zu. Das Ziel trifft danach schlechter und ist leichter zu treffen.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'geschick', reichweite: 1, schadensart: 'stich', mana: 0, treffer: 2, zustand: { name: 'Getäuscht', runden: 2, treffer: -3, verteidigung: -2 } } },
    { id: 'hinterhalt', name: 'Hinterhalt', abLevel: 2, beschreibung: 'Überraschungsstich mit viel Schaden.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 5, stat: 'geschick', reichweite: 1, schadensart: 'stich', mana: 0 } },
    { id: 'flink', name: 'Flink', abLevel: 2, beschreibung: 'Schneller als die anderen denken.', wirkung: { typ: 'passiv', werte: { initiative: 2 }, bewegung: 1, treffer: 1 } },
    { id: 'giftklinge', name: 'Giftklinge', abLevel: 2, beschreibung: 'Kleiner Schnitt, aber das Gift arbeitet weiter.', wirkung: { typ: 'angriff', wuerfel: 'W4', bonus: 2, stat: 'geschick', reichweite: 1, schadensart: 'stich', element: 'gift', mana: 0, zustand: { name: 'Vergiftet', runden: 3, gift: 3 } } },
    { id: 'wurfmesser', name: 'Wurfmesser', abLevel: 3, beschreibung: 'Ein Fächer aus Messern auf Entfernung.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'geschick', reichweite: 4, schadensart: 'stich', mana: 0, flaeche: 1 } },
    { id: 'rauchbombe', name: 'Rauchbombe', abLevel: 3, beschreibung: 'Im Rauch sind du und alle neben dir schwer zu treffen.', wirkung: { typ: 'staerken', reichweite: 1, mana: 0, alle: true, zustand: { name: 'Im Rauch', runden: 2, verteidigung: 4 } } },
    { id: 'schatten', name: 'Schattengänger', abLevel: 4, beschreibung: 'Eins mit der Dunkelheit.', wirkung: { typ: 'passiv', werte: { geschick: 2 } } },
    { id: 'ausweichen', name: 'Ausweichen', abLevel: 4, beschreibung: 'Wo du warst, bist du nicht mehr.', wirkung: { typ: 'passiv', verteidigung: 2 } },
    { id: 'meucheln', name: 'Meucheln', abLevel: 6, beschreibung: 'Lautlos und endgültig.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 9, stat: 'geschick', reichweite: 1, schadensart: 'stich', mana: 0, treffer: 2 } },
  ]),
  ...S('barde', [
    { id: 'mutlied', name: 'Mutlied', start: true, abLevel: 1, beschreibung: 'Alle in Hörweite kämpfen besser.', wirkung: { typ: 'staerken', reichweite: 3, mana: 4, alle: true, zustand: { name: 'Ermutigt', runden: 2, treffer: 2, schaden: 1 } } },
    { id: 'spottlied', name: 'Spottlied', abLevel: 2, beschreibung: 'Beißender Spott verletzt und bringt das Ziel aus dem Konzept.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'charisma', reichweite: 4, schadensart: 'magie', mana: 3, zustand: { name: 'Verspottet', runden: 2, treffer: -2 } } },
    { id: 'heilende_weise', name: 'Heilende Weise', abLevel: 2, beschreibung: 'Ein Lied, das Wunden schließt.', wirkung: { typ: 'heilen', wuerfel: 'W6', bonus: 2, stat: 'charisma', reichweite: 3, mana: 3 } },
    { id: 'schlaflied', name: 'Schlaflied', abLevel: 2, beschreibung: 'Das Ziel nickt ein und setzt seinen nächsten Zug aus.', wirkung: { typ: 'angriff', wuerfel: 'W4', bonus: 0, stat: 'charisma', reichweite: 4, schadensart: 'magie', mana: 5, treffer: 2, zustand: { name: 'Schläft', runden: 1, aussetzen: true } } },
    { id: 'charmant', name: 'Charmant', abLevel: 3, beschreibung: 'Alle mögen dich. Dazu kennst du mehr Lieder.', wirkung: { typ: 'passiv', werte: { charisma: 2 }, mana: 5 } },
    { id: 'marschlied', name: 'Marschlied', abLevel: 3, beschreibung: 'Im Takt läuft es sich schneller und sicherer.', wirkung: { typ: 'staerken', reichweite: 4, mana: 3, alle: true, zustand: { name: 'Im Takt', runden: 3, bewegung: 2, verteidigung: 1 } } },
    { id: 'schlachtgesang', name: 'Schlachtgesang', abLevel: 4, beschreibung: 'Eine Schallwelle trifft das Ziel und alle daneben.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'charisma', reichweite: 4, schadensart: 'schlag', mana: 6, flaeche: 1 } },
    { id: 'ballade', name: 'Ballade der Helden', abLevel: 4, beschreibung: 'Heilt alle, die zuhören.', wirkung: { typ: 'heilen', wuerfel: 'W6', bonus: 1, stat: 'charisma', reichweite: 3, mana: 7, alle: true } },
    { id: 'grosses_finale', name: 'Großes Finale', abLevel: 6, beschreibung: 'Der Schlussakkord. Danach ist es still.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 8, stat: 'charisma', reichweite: 5, schadensart: 'magie', mana: 10, flaeche: 1 } },
  ]),
  ...S('beschwoerer', [
    { id: 'irrlicht', name: 'Irrlicht', start: true, abLevel: 1, beschreibung: 'Umschwirrt das Ziel und macht es für alle leichter zu treffen.', wirkung: { typ: 'angriff', wuerfel: 'W4', bonus: 2, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'licht', mana: 4, treffer: 2, zustand: { name: 'Umschwirrt', runden: 2, verteidigung: -3 } } },
    { id: 'geisterfaust', name: 'Geisterfaust', abLevel: 2, beschreibung: 'Ein Geist schlägt zu (ignoriert Rüstung).', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'intelligenz', reichweite: 4, schadensart: 'schlag', mana: 4 } },
    { id: 'rankenfalle', name: 'Rankenfalle', abLevel: 2, beschreibung: 'Ranken halten das Ziel fest.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'pflanzen', mana: 4, zustand: { name: 'Festgehalten', runden: 2, bewegung: -6, treffer: -1 } } },
    { id: 'steinhaut', name: 'Steinhaut', abLevel: 2, beschreibung: 'Ein Erdgeist schützt dich oder einen Verbündeten.', wirkung: { typ: 'staerken', reichweite: 4, mana: 4, zustand: { name: 'Steinhaut', runden: 3, ruestung: 3 } } },
    { id: 'seelenband', name: 'Seelenband', abLevel: 3, beschreibung: 'Die Geister kennen deinen Namen.', wirkung: { typ: 'passiv', werte: { glauben: 1, intelligenz: 1 }, mana: 4 } },
    { id: 'lebensraub', name: 'Lebensraub', abLevel: 3, beschreibung: 'Heilt dich um die Hälfte des Schadens.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'intelligenz', reichweite: 3, schadensart: 'magie', element: 'dunkelheit', mana: 5, raub: true } },
    { id: 'schattenruf', name: 'Schattenruf', abLevel: 4, beschreibung: 'Dunkle Wesen greifen an.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 5, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'dunkelheit', mana: 7 } },
    { id: 'geisterschwarm', name: 'Geisterschwarm', abLevel: 4, beschreibung: 'Ein Schwarm fällt über eine ganze Gruppe her.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', mana: 8, flaeche: 2 } },
    { id: 'ahnenkreis', name: 'Kreis der Ahnen', abLevel: 6, beschreibung: 'Die Ahnen kämpfen an eurer Seite.', wirkung: { typ: 'staerken', reichweite: 4, mana: 10, alle: true, zustand: { name: 'Ahnenkraft', runden: 3, treffer: 2, schaden: 3, verteidigung: 1 } } },
  ]),
];

export function skillNachId(id: string | undefined): Skill | undefined {
  return SKILLS.find((s) => s.id === id);
}

/** Skills, die man beim Aufstieg wählt (ohne den Start-Skill). */
export function klassenSkills(k: KlasseId | undefined): Skill[] {
  return SKILLS.filter((s) => s.klasse === k && !s.start);
}

export function startSkill(k: KlasseId | undefined): Skill | undefined {
  return SKILLS.find((s) => s.klasse === k && s.start);
}

// ---------- Beschreibung ----------

const plus = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);

/** Veränderungen eines Zustands, z. B. „Treffer +2, Rüstung +1“. */
export function zustandText(z: Zustand): string {
  return [
    z.aussetzen ? 'setzt aus' : '',
    z.gift ? `${z.gift} Schaden je Runde` : '',
    z.treffer ? `Treffer ${plus(z.treffer)}` : '',
    z.schaden ? `Schaden ${plus(z.schaden)}` : '',
    z.verteidigung ? `Verteidigung ${plus(z.verteidigung)}` : '',
    z.ruestung ? `Rüstung ${plus(z.ruestung)}` : '',
    z.bewegung ? `Bewegung ${plus(z.bewegung)}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

function dauer(z: Zustand): string {
  return z.aussetzen ? '1 Zug' : `${z.runden} Runden`;
}

/** Werte eines Skills in einer Zeile (Charakterblatt, Skill-Wahl, Kampf). */
export function skillWerte(s: Skill): string {
  const w = s.wirkung;
  if (w.typ === 'passiv') {
    const t = [
      ...Object.entries(w.werte ?? {}).map(([k, v]) => `${STATS.find((x) => x.id === k)?.name} ${plus(v ?? 0)}`),
      zustandText({ name: '', runden: 0, treffer: w.treffer, schaden: w.schaden, verteidigung: w.verteidigung, ruestung: w.ruestung, bewegung: w.bewegung }),
      w.leben ? `Leben ${plus(w.leben)}` : '',
      w.mana ? `Mana ${plus(w.mana)}` : '',
      w.reichweite ? `Reichweite ${plus(w.reichweite)} (Fernkampf)` : '',
    ];
    return `immer aktiv: ${t.filter(Boolean).join(', ')}`;
  }
  const kosten = w.mana ? `${w.mana} Mana` : '1× pro Kampf';
  const wuerfel = (x: { wuerfel: WuerfelArt; bonus: number }) => `${x.wuerfel}${x.bonus ? `+${x.bonus}` : ''}`;
  if (w.typ === 'staerken') return [w.alle ? `alle bis ${w.reichweite} Felder` : `eine Figur bis ${w.reichweite} Felder`, `${zustandText(w.zustand)} (${dauer(w.zustand)})`, kosten].join(' · ');
  if (w.typ === 'heilen') return [`heilt ${wuerfel(w)}`, w.alle ? `alle bis ${w.reichweite} Felder` : `Reichweite ${w.reichweite}`, kosten].join(' · ');
  return [
    `Schaden ${wuerfel(w)}${w.element ? ` ${ELEMENTE[w.element]}` : ''}`,
    `Reichweite ${w.reichweite}`,
    w.treffer ? `Treffer ${plus(w.treffer)}` : '',
    w.flaeche ? `Umkreis ${w.flaeche} (halber Schaden)` : '',
    w.zustand ? `${zustandText(w.zustand)} (${dauer(w.zustand)})` : '',
    w.raub ? 'heilt dich' : '',
    kosten,
  ]
    .filter(Boolean)
    .join(' · ');
}
