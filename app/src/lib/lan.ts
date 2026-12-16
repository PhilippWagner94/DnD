import type { KampfEreignis } from './kampf';
import type { Tisch } from './tisch';
import type { Aktionswunsch, Charakter, Spielstand, Wurf } from './typen';

// WLAN-Modus (Wunsch Philipp, 16.12.): Die Spielleitung ist Host. Die Handys verbinden sich per WebRTC direkt mit ihr,
// schicken ihre Würfe, Wünsche, Kampfzüge und Charakter-Änderungen an den Host und bekommen alles vom Host.
// Nur der Host gleicht mit GitHub ab (etwa jede Minute) – so gibt es keine Konflikte und kaum Abfragen.
// Den Verbindungsaufbau (Angebot/Antwort) tauschen die Handys einmalig über dnd/lan/<geraetId>.json aus.

/** Datei für den Verbindungsaufbau: der Spieler schreibt `angebot`, der Host ergänzt `antwort`. */
export interface LanSignal {
  format: 'dnd-lan';
  version: 1;
  von: string;
  name: string;
  /** zufällige ID dieses Verbindungsversuchs */
  versuch: string;
  zeit: string;
  angebot: string;
  antwort?: string;
  hostId?: string;
}

export function istLanSignal(x: unknown): x is LanSignal {
  return !!x && typeof x === 'object' && (x as LanSignal).format === 'dnd-lan' && typeof (x as LanSignal).angebot === 'string';
}

/** Angebote älter als das werden vom Host nicht mehr beantwortet. */
export const SIGNAL_MAX_ALTER_MS = 90_000;

export function signalOffen(s: LanSignal, jetzt = Date.now()): boolean {
  return !s.antwort && jetzt - new Date(s.zeit).getTime() < SIGNAL_MAX_ALTER_MS;
}

/** Was über die Verbindung geht. Listen werden beim Empfänger vereinigt (nichts wird überschrieben). */
export type LanDaten =
  | { art: 'tisch'; tisch: Tisch | null }
  | { art: 'wuerfe'; missionId: string; wuerfe: Wurf[] }
  | { art: 'wuensche'; missionId: string; wuensche: Aktionswunsch[] }
  | { art: 'kampf'; missionId: string; ereignisse: KampfEreignis[] }
  | { art: 'spiel'; missionId: string; spielstand: Spielstand | null }
  | { art: 'charaktere'; charaktere: Charakter[] };

export type LanNachricht =
  | { typ: 'hallo'; geraetId: string; name: string }
  | { typ: 'daten'; daten: LanDaten }
  /** Host hat übernommen (der Spieler muss es nicht mehr selbst hochladen) */
  | { typ: 'ack'; art: 'wuerfe' | 'wuensche' | 'kampf'; ids: string[] }
  | { typ: 'ack'; art: 'charaktere'; stand: { id: string; geaendert: string }[] }
  | { typ: 'ping' };

/** Größere Nachrichten werden zerlegt (manche Browser vertragen nur ~16 KB pro Nachricht). */
export const TEIL_GROESSE = 15_000;

export interface Teil {
  typ: 'teil';
  id: string;
  i: number;
  n: number;
  text: string;
}

export function zerlegen(text: string, id: string, groesse = TEIL_GROESSE): string[] {
  if (text.length <= groesse) return [text];
  const n = Math.ceil(text.length / groesse);
  return Array.from({ length: n }, (_, i) => JSON.stringify({ typ: 'teil', id, i, n, text: text.slice(i * groesse, (i + 1) * groesse) } satisfies Teil));
}

/** Setzt Teile wieder zusammen. Liefert die fertige Nachricht oder null, solange Teile fehlen. */
export function zusammensetzer() {
  const puffer = new Map<string, string[]>();
  return (roh: string): LanNachricht | null => {
    let x: unknown;
    try {
      x = JSON.parse(roh);
    } catch {
      return null;
    }
    const t = x as Teil;
    if (t?.typ !== 'teil') return istNachricht(x) ? x : null;
    const liste = puffer.get(t.id) ?? new Array<string>(t.n);
    liste[t.i] = t.text;
    puffer.set(t.id, liste);
    if (liste.filter((s) => s !== undefined).length < t.n) return null;
    puffer.delete(t.id);
    try {
      const ganz = JSON.parse(liste.join(''));
      return istNachricht(ganz) ? ganz : null;
    } catch {
      return null;
    }
  };
}

export function istNachricht(x: unknown): x is LanNachricht {
  const t = (x as LanNachricht)?.typ;
  return t === 'hallo' || t === 'daten' || t === 'ack' || t === 'ping';
}

/** Wie lange ohne Lebenszeichen, bis die Verbindung als getrennt gilt. */
export const STILLE_MAX_MS = 15_000;
/** Host schreibt im WLAN-Modus höchstens so oft nach GitHub. */
export const HOST_UPLOAD_MS = 60_000;
