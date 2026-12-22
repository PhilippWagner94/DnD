import type { SpezialTyp } from '../lib/spezial';
import type { Folge, StatId } from '../lib/typen';

// Konsequenzen bei Misserfolg (0.12.0). In Szenen angekündigte Folgen stehen bei der Probe bzw. am Minispiel (data/missionen);
// hier stehen die Ideen, die die Spielleitung zusätzlich mit einem Tipp vergeben kann.
// Ohne `leben`, `stat` und `rueckstand` ist es eine reine Erzählfolge.

const ALLGEMEIN: Folge[] = [
  { text: 'Leichte Blessur', leben: 2 },
  { text: 'Schwer getroffen', leben: 5 },
  { text: 'Zeit verloren: Was auch immer hinter euch ist, holt auf.' },
];

const JE_STAT: Record<StatId, Folge[]> = {
  staerke: [
    { text: 'Muskel gezerrt', stat: 'staerke', wert: -1 },
    { text: 'Es kracht laut. Jeder in der Nähe weiß jetzt, wo ihr seid.' },
  ],
  geschick: [
    { text: 'Knöchel verstaucht', stat: 'geschick', wert: -1 },
    { text: 'Übel gestürzt', leben: 3 },
  ],
  intelligenz: [
    { text: 'Der Kopf dröhnt', stat: 'intelligenz', wert: -1 },
    { text: 'Du bist dir ganz sicher – und liegst falsch. (Spielleitung flüstert eine falsche Fährte.)' },
  ],
  glauben: [
    { text: 'Zweifel nagen an dir', stat: 'glauben', wert: -1 },
    { text: 'Etwas hat dein Gebet gehört. Nur nicht das, was du gerufen hast.' },
  ],
  charisma: [
    { text: 'Bloßgestellt', stat: 'charisma', wert: -1 },
    { text: 'Dein Gegenüber merkt sich das und verlangt beim nächsten Mal einen Gefallen.' },
  ],
  ausdauer: [
    { text: 'Erschöpft', stat: 'ausdauer', wert: -1 },
    { text: 'Unterkühlt', leben: 3 },
  ],
  wahrnehmung: [
    { text: 'Abgelenkt', stat: 'wahrnehmung', wert: -1 },
    { text: 'Du übersiehst etwas Wichtiges. (Spielleitung merkt es sich für später.)' },
  ],
  initiative: [
    { text: 'Aus dem Tritt', stat: 'initiative', wert: -2 },
    { text: 'Zu langsam: ein Treffer', leben: 3 },
  ],
};

/** Ideen für eine misslungene Probe: erst passend zum Wert, dann allgemein. */
export function folgenIdeen(stat: StatId): Folge[] {
  return [...JE_STAT[stat], ...ALLGEMEIN];
}

/** Ideen für ein gescheitertes Minispiel. */
export const MINISPIEL_FOLGEN: Record<SpezialTyp, Folge[]> = {
  rennen: [
    { text: 'Eingeholt und verletzt', leben: 4 },
    { text: 'Völlig ausgepumpt', stat: 'ausdauer', wert: -1 },
    { text: 'Aus der Puste: im nächsten Kampf langsamer', stat: 'initiative', wert: -2 },
    { text: 'Unterwegs geht etwas verloren. (Spielleitung bestimmt, was.)' },
  ],
  labyrinth: [
    { text: 'Stundenlang im Kreis gelaufen', stat: 'ausdauer', wert: -1 },
    { text: 'Der Wächter erwischt euch', leben: 4 },
    { text: 'Verloren und verwirrt', stat: 'wahrnehmung', wert: -1 },
    { text: 'Ihr findet hinaus – aber der Wächter kennt jetzt euren Geruch.' },
  ],
  raetsel: [
    { text: 'Das Schloss wehrt sich: ein Schlag aus Licht', leben: 3 },
    { text: 'Die Stimmen lassen euch nicht mehr los', stat: 'intelligenz', wert: -1 },
    { text: 'Der Mechanismus löst Alarm aus. Etwas ist aufgewacht.' },
    { text: 'Das Tor öffnet sich trotzdem, fordert aber ein Pfand. (Spielleitung bestimmt, was.)' },
  ],
};
