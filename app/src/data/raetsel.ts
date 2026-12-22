// Zeichenschloss (0.12.0): Statt die Zeichen direkt zu zeigen, bekommt jede Figur Sprüche, die ein Zeichen umschreiben.
// Ein Spruch allein passt immer auf mehrere Zeichen; erst zwei Sprüche zusammen lassen genau eines übrig.
// `passt` legt fest, was gilt – die Spielleitung sieht die Auflösung.

export const ZEICHEN: Record<string, string> = {
  '❄️': 'Schneeflocke',
  '🔥': 'Feuer',
  '🌙': 'Mond',
  '☀️': 'Sonne',
  '⭐': 'Stern',
  '🌊': 'Welle',
  '🐟': 'Fisch',
  '🐺': 'Wolf',
  '🦅': 'Adler',
  '🌲': 'Tanne',
  '⛰️': 'Berg',
  '⚔️': 'Schwerter',
};

export interface Eigenschaft {
  id: string;
  passt: string[];
  /** verschiedene Umschreibungen derselben Eigenschaft */
  sprueche: string[];
}

export const EIGENSCHAFTEN: Eigenschaft[] = [
  { id: 'augen', passt: ['🐟', '🐺', '🦅'], sprueche: ['Es sieht dich an, doch es wird dir nie antworten.', 'Es hat Augen und Hunger, aber keine Worte.'] },
  { id: 'licht', passt: ['🔥', '🌙', '☀️', '⭐'], sprueche: ['Wo es ist, weicht die Dunkelheit zurück.', 'Wer sich verirrt hat, ist froh über seinen Schein.'] },
  { id: 'luft', passt: ['🌙', '☀️', '⭐', '🦅', '❄️'], sprueche: ['Zwischen ihm und dem Boden ist nichts als Luft.', 'Du findest es über dir, und nichts hält es fest.'] },
  { id: 'wasser', passt: ['🌊', '🐟', '❄️'], sprueche: ['Es ist aus Wasser, oder das Wasser ist sein Zuhause.', 'Es wurde aus Wasser gemacht oder im Wasser geboren.'] },
  { id: 'nacht', passt: ['🌙', '⭐', '🐺'], sprueche: ['Wenn der Tag stirbt, beginnt seine Stunde.', 'Die Nacht kennt es gut, der Mittag kaum.'] },
  { id: 'fest', passt: ['🌲', '⛰️'], sprueche: ['Es steht, wo es immer stand, und geht nirgendwohin.', 'Du kannst zu ihm gehen. Zu dir kommt es nie.'] },
  { id: 'schar', passt: ['❄️', '⭐', '🌊', '🐟', '🐺', '🌲'], sprueche: ['Selten kommt es allein: Wo eines ist, sind viele.', 'Zähl sie nicht, du würdest nicht fertig.'] },
  { id: 'hand', passt: ['🔥', '⚔️'], sprueche: ['Menschenhände können es erschaffen.', 'Ohne die Schmiede gäbe es das eine nicht, ohne das andere keine Schmiede.'] },
  { id: 'glut', passt: ['🔥', '☀️'], sprueche: ['Komm ihm zu nah, und du verbrennst.', 'Eis fürchtet es mehr als alles andere.'] },
  { id: 'einzig', passt: ['🌙', '☀️'], sprueche: ['So weit du auch reist: Es gibt nur dieses eine.', 'Alle Völker kennen dasselbe, keines hat ein zweites.'] },
  { id: 'scharf', passt: ['⚔️', '🐺', '🦅'], sprueche: ['Klinge, Zahn oder Kralle: Es ist gemacht, um Blut zu ziehen.', 'Was es trifft, das blutet.'] },
  { id: 'hart', passt: ['⛰️', '⚔️'], sprueche: ['Stein oder Stahl: Kein Sturm kann es biegen.', 'Es ist härter als jeder Knochen.'] },
  { id: 'wandel', passt: ['🔥', '🌊', '🌙'], sprueche: ['Seine Gestalt bleibt nie gleich: mal groß, mal klein.', 'Es wächst und schrumpft und bleibt doch dasselbe.'] },
];

export function eigenschaft(id: string): Eigenschaft | undefined {
  return EIGENSCHAFTEN.find((e) => e.id === id);
}
