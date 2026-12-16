import type { Element, KlasseId, StatId, WuerfelArt } from '../lib/typen';

// Klassen-Skills (KONZEPT Abschnitt 10): Pro Levelaufstieg wählt der Spieler einen Skill aus der Liste seiner Klasse,
// soweit das Level reicht. Aktive Skills kosten im Kampf Mana (Klassen ohne Mana: einmal pro Kampf).

export type SkillWirkung =
  | { typ: 'angriff'; wuerfel: WuerfelArt; bonus: number; stat: StatId; reichweite: number; schadensart: Element; element?: Element; mana: number }
  | { typ: 'heilen'; wuerfel: WuerfelArt; bonus: number; stat: StatId; reichweite: number; mana: number }
  | { typ: 'passiv'; werte?: Partial<Record<StatId, number>>; ruestung?: number; bewegung?: number; leben?: number };

export interface Skill {
  id: string;
  klasse: KlasseId;
  name: string;
  abLevel: number;
  beschreibung: string;
  wirkung: SkillWirkung;
}

const S = (klasse: KlasseId, liste: Omit<Skill, 'klasse'>[]): Skill[] => liste.map((s) => ({ ...s, klasse }));

export const SKILLS: Skill[] = [
  ...S('krieger', [
    { id: 'wuchtschlag', name: 'Wuchtschlag', abLevel: 2, beschreibung: 'Schwerer Hieb, ignoriert Rüstung.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'staerke', reichweite: 1, schadensart: 'schlag', mana: 0 } },
    { id: 'standhaft', name: 'Standhaft', abLevel: 2, beschreibung: 'Rüstung +1 und Leben +5.', wirkung: { typ: 'passiv', ruestung: 1, leben: 5 } },
    { id: 'wirbelklinge', name: 'Wirbelklinge', abLevel: 3, beschreibung: 'Weiter Schnitt (Reichweite 2).', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'staerke', reichweite: 2, schadensart: 'schnitt', mana: 0 } },
    { id: 'kampfgeist', name: 'Kampfgeist', abLevel: 4, beschreibung: 'Stärke +1, Ausdauer +1.', wirkung: { typ: 'passiv', werte: { staerke: 1, ausdauer: 1 } } },
  ]),
  ...S('magier', [
    { id: 'feuerball', name: 'Feuerball', abLevel: 2, beschreibung: 'Feuerschaden auf Entfernung.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'feuer', mana: 4 } },
    { id: 'eislanze', name: 'Eislanze', abLevel: 2, beschreibung: 'Wasser-/Eisschaden, durchbohrt.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 3, stat: 'intelligenz', reichweite: 5, schadensart: 'stich', element: 'wasser', mana: 3 } },
    { id: 'arkanes_wissen', name: 'Arkanes Wissen', abLevel: 3, beschreibung: 'Intelligenz +2.', wirkung: { typ: 'passiv', werte: { intelligenz: 2 } } },
    { id: 'blitz', name: 'Kettenblitz', abLevel: 4, beschreibung: 'Starker Blitz.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 4, stat: 'intelligenz', reichweite: 6, schadensart: 'magie', element: 'licht', mana: 6 } },
  ]),
  ...S('bogenschuetze', [
    { id: 'gezielter_schuss', name: 'Gezielter Schuss', abLevel: 2, beschreibung: 'Präziser Schuss mit mehr Schaden.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 2, stat: 'geschick', reichweite: 7, schadensart: 'stich', mana: 0 } },
    { id: 'falkenauge', name: 'Falkenauge', abLevel: 2, beschreibung: 'Wahrnehmung +2.', wirkung: { typ: 'passiv', werte: { wahrnehmung: 2 } } },
    { id: 'giftpfeil', name: 'Giftpfeil', abLevel: 3, beschreibung: 'Pfeil mit Gift.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'geschick', reichweite: 6, schadensart: 'stich', element: 'gift', mana: 0 } },
    { id: 'leichtfuss', name: 'Leichtfuß', abLevel: 4, beschreibung: 'Bewegung +1, Geschick +1.', wirkung: { typ: 'passiv', bewegung: 1, werte: { geschick: 1 } } },
  ]),
  ...S('heiler', [
    { id: 'grosse_heilung', name: 'Große Heilung', abLevel: 2, beschreibung: 'Heilt viel, Reichweite 3.', wirkung: { typ: 'heilen', wuerfel: 'W8', bonus: 3, stat: 'glauben', reichweite: 3, mana: 4 } },
    { id: 'heiliges_licht', name: 'Heiliges Licht', abLevel: 2, beschreibung: 'Lichtschaden, stark gegen Dunkles.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'glauben', reichweite: 4, schadensart: 'magie', element: 'licht', mana: 3 } },
    { id: 'segen', name: 'Segen', abLevel: 3, beschreibung: 'Glauben +2.', wirkung: { typ: 'passiv', werte: { glauben: 2 } } },
    { id: 'schutzaura', name: 'Schutzaura', abLevel: 4, beschreibung: 'Rüstung +1, Leben +5.', wirkung: { typ: 'passiv', ruestung: 1, leben: 5 } },
  ]),
  ...S('schurke', [
    { id: 'hinterhalt', name: 'Hinterhalt', abLevel: 2, beschreibung: 'Überraschungsstich mit viel Schaden.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'geschick', reichweite: 1, schadensart: 'stich', mana: 0 } },
    { id: 'flink', name: 'Flink', abLevel: 2, beschreibung: 'Initiative +2, Bewegung +1.', wirkung: { typ: 'passiv', werte: { initiative: 2 }, bewegung: 1 } },
    { id: 'wurfmesser', name: 'Wurfmesser', abLevel: 3, beschreibung: 'Messer auf Entfernung.', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 1, stat: 'geschick', reichweite: 4, schadensart: 'stich', mana: 0 } },
    { id: 'schatten', name: 'Schattengänger', abLevel: 4, beschreibung: 'Geschick +2.', wirkung: { typ: 'passiv', werte: { geschick: 2 } } },
  ]),
  ...S('barde', [
    { id: 'spottlied', name: 'Spottlied', abLevel: 2, beschreibung: 'Beißender Spott verletzt (Magie).', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'charisma', reichweite: 4, schadensart: 'magie', mana: 2 } },
    { id: 'heilende_weise', name: 'Heilende Weise', abLevel: 2, beschreibung: 'Ein Lied heilt (Reichweite 3).', wirkung: { typ: 'heilen', wuerfel: 'W6', bonus: 1, stat: 'charisma', reichweite: 3, mana: 2 } },
    { id: 'charmant', name: 'Charmant', abLevel: 3, beschreibung: 'Charisma +2.', wirkung: { typ: 'passiv', werte: { charisma: 2 } } },
    { id: 'schlachtgesang', name: 'Schlachtgesang', abLevel: 4, beschreibung: 'Starker Schallschlag.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'charisma', reichweite: 4, schadensart: 'schlag', mana: 4 } },
  ]),
  ...S('beschwoerer', [
    { id: 'geisterfaust', name: 'Geisterfaust', abLevel: 2, beschreibung: 'Ein Geist schlägt zu (ignoriert Rüstung).', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 2, stat: 'intelligenz', reichweite: 4, schadensart: 'schlag', mana: 3 } },
    { id: 'rankenfalle', name: 'Rankenfalle', abLevel: 2, beschreibung: 'Ranken schnüren ein (Pflanzen).', wirkung: { typ: 'angriff', wuerfel: 'W6', bonus: 1, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'pflanzen', mana: 2 } },
    { id: 'seelenband', name: 'Seelenband', abLevel: 3, beschreibung: 'Glauben +1, Intelligenz +1.', wirkung: { typ: 'passiv', werte: { glauben: 1, intelligenz: 1 } } },
    { id: 'schattenruf', name: 'Schattenruf', abLevel: 4, beschreibung: 'Dunkle Wesen greifen an.', wirkung: { typ: 'angriff', wuerfel: 'W8', bonus: 3, stat: 'intelligenz', reichweite: 5, schadensart: 'magie', element: 'dunkelheit', mana: 5 } },
  ]),
];

export function skillNachId(id: string | undefined): Skill | undefined {
  return SKILLS.find((s) => s.id === id);
}

export function klassenSkills(k: KlasseId | undefined): Skill[] {
  return SKILLS.filter((s) => s.klasse === k);
}
