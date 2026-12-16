import { figurDatei } from '../data/bilder';
import { klasseNachId } from '../data/klassen';
import type { Charakter } from '../lib/typen';
import { Figur } from './Figur';

/** Porträt eines Charakters mit Klassenfarbe als Ring (KONZEPT Abschnitt 3.4). */
export function Portraet({ c, groesse = 52 }: { c: Pick<Charakter, 'volk' | 'geschlecht' | 'klasse' | 'name'>; groesse?: number }) {
  const farbe = klasseNachId(c.klasse)?.farbe ?? 'var(--line)';
  if (!c.volk) {
    return (
      <span className="figur leer" style={{ width: groesse, height: groesse, borderColor: farbe }}>
        ?
      </span>
    );
  }
  return (
    <span className="ring" style={{ borderColor: farbe }}>
      <Figur datei={figurDatei(c.volk, c.geschlecht ?? 'w')} groesse={groesse} titel={c.name} />
    </span>
  );
}
