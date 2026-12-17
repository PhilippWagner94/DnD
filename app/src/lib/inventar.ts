import { STATS } from '../data/balance';
import type { InventarEintrag } from './ausruestung';
import { inventarEintraege } from './ausruestung';
import { belohnungAnwenden } from './belohnung';
import type { Belohnung, Charakter, Geschenk } from './typen';
import { abgeleitet, gesamtWerte } from './werte';

// Gegenstände benutzen (Verbrauch) und an Mitspieler verschenken (Handel).
// Der Schenkende vermerkt das Geschenk an seinem eigenen Charakter; das Handy des Empfängers übernimmt es
// als Belohnung „Gegenstand“. So schreibt niemand in fremde Dateien – das klappt über GitHub und im WLAN.

export function eintragNachInstanz(c: Charakter, instanz: string): InventarEintrag | undefined {
  return inventarEintraege(c).find((e) => e.instanz === instanz);
}

/** Gegenstand aus dem Inventar nehmen (verschenkt oder verbraucht). */
export function gegenstandAbgeben(c: Charakter, instanz: string): Charakter {
  if (c.abgegeben?.includes(instanz)) return c;
  return { ...c, abgegeben: [...(c.abgegeben ?? []), instanz] };
}

/** Verbrauchsgegenstand benutzen: Leben auffüllen und/oder Stat-Bonus bis nach dem nächsten Kampf; danach ist er weg. */
export function gegenstandBenutzen(c: Charakter, instanz: string, effektId: string, jetzt = new Date()): { c: Charakter; text: string } | null {
  const e = eintragNachInstanz(c, instanz);
  const v = e?.item?.typ === 'sonstiges' ? e.item.verbrauch : undefined;
  if (!e || !v) return null;
  let neu = gegenstandAbgeben(c, instanz);
  const teile: string[] = [];
  if (v.leben) {
    const max = abgeleitet(c, gesamtWerte(c)).leben;
    const vorher = Math.min(c.leben ?? max, max);
    neu = { ...neu, leben: Math.min(max, vorher + v.leben) };
    teile.push(`+${Math.min(max, vorher + v.leben) - vorher} Leben`);
  }
  if (v.stat && v.wert) {
    neu = { ...neu, effekte: [...(neu.effekte ?? []), { id: effektId, stat: v.stat, wert: v.wert, dauer: 'naechsterKampf', grund: e.text, zeit: jetzt.toISOString() }] };
    teile.push(`+${v.wert} ${STATS.find((x) => x.id === v.stat)?.name ?? v.stat} bis nach dem nächsten Kampf`);
  }
  return { c: neu, text: `${e.text} benutzt${teile.length ? `: ${teile.join(', ')}` : ''}` };
}

/** Schenken: Gegenstand weg und Geschenk am eigenen Charakter vermerken. */
export function verschenken(c: Charakter, e: InventarEintrag, an: string, id: string, jetzt = new Date()): Charakter {
  const g: Geschenk = { id, zeit: jetzt.toISOString(), an, gegenstand: e.text, item: e.item?.eigen ? e.item : undefined };
  return { ...gegenstandAbgeben(c, e.instanz), geschenke: [...(c.geschenke ?? []), g] };
}

/** Geschenke anderer an diesen Charakter, die er noch nicht als Belohnung hat, werden übernommen. */
export function geschenkeUebernehmen(c: Charakter, alle: Charakter[]): Charakter {
  let neu = c;
  for (const von of alle) {
    if (von.id === c.id) continue;
    for (const g of von.geschenke ?? []) {
      if (g.an !== c.id || neu.belohnungen?.some((b) => b.id === g.id)) continue;
      const b: Belohnung = g.leben
        ? { id: g.id, zeit: g.zeit, art: 'leben', wert: g.leben, grund: `Geheilt von ${von.name}` }
        : { id: g.id, zeit: g.zeit, art: 'gegenstand', gegenstand: g.gegenstand, item: g.item, grund: `Geschenk von ${von.name}` };
      neu = belohnungAnwenden(neu, b);
    }
  }
  return neu;
}
