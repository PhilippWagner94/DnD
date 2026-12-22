import { belohnungErstellen } from '../lib/belohnung';
import { folgeWirkung, rueckstandMerken } from '../lib/folgen';
import { lebt } from '../lib/kampf';
import { erzaehlen } from '../lib/spielstand';
import type { Folge } from '../lib/typen';
import { holeKampf, kampfAktion } from './kampf';
import { belohnungVergeben, spielAendern } from './spiel';
import { charakterSpeichern, holeStand, neueId } from './store';

/**
 * Spielleitung ändert das Leben einer Figur (+ heilen, − Schaden). Läuft gerade ein Kampf mit ihr, zählt es dort,
 * sonst würde das Kampfende den Wert wieder überschreiben.
 */
export function lebenAendern(charakterId: string, delta: number, grund: string) {
  if (!delta) return;
  const kampf = holeKampf().stand;
  const t = kampf && !kampf.ende ? kampf.teilnehmer.find((x) => x.charakterId === charakterId) : undefined;
  if (kampf && t) {
    kampfAktion({ art: 'leben', kampfId: kampf.kampfId, wer: t.id, delta, grund: delta > 0 && !lebt(t) ? `${grund}, steht wieder auf` : grund });
    return;
  }
  belohnungVergeben(charakterId, belohnungErstellen({ art: 'leben', wert: delta, grund }, neueId(), holeStand().geraet.id), (neu) => charakterSpeichern(neu));
}

/** Konsequenz anwenden und für alle erzählen. */
export function folgeAnwenden(f: Folge, ids: string[], anlass: string) {
  const { daten, geraet } = holeStand();
  for (const id of ids) {
    if (f.leben) lebenAendern(id, -f.leben, f.text);
    if (f.stat && f.wert) {
      belohnungVergeben(id, belohnungErstellen({ art: 'stat', stat: f.stat, wert: f.wert, dauer: 'naechsterKampf', grund: f.text }, neueId(), geraet.id), (neu) => charakterSpeichern(neu));
    }
  }
  const namen = ids.map((id) => daten.charaktere.find((c) => c.id === id)?.name ?? '?').join(', ');
  const wirkung = folgeWirkung(f);
  spielAendern((s) => {
    if (!s) return s;
    const neu = f.rueckstand ? rueckstandMerken(s, ids, f.rueckstand, geraet.id) : s;
    return erzaehlen(neu, `💥 ${anlass} – ${namen}: ${f.text}${wirkung ? ` (${wirkung})` : ''}`, [], geraet.id, neueId(), new Date(), 'belohnung');
  });
}
