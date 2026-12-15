import type { VolkId } from '../lib/typen';

// Startauswahl der Völker (docs/KONZEPT.md Abschnitt 3.1). Werte und Boni folgen in Phase 2.
export const VOELKER: { id: VolkId; name: string }[] = [
  { id: 'mensch', name: 'Mensch' },
  { id: 'elf', name: 'Elf' },
  { id: 'zwerg', name: 'Zwerg' },
  { id: 'wolfsmensch', name: 'Wolfsmensch' },
  { id: 'katzenmensch', name: 'Katzenmensch' },
  { id: 'daemon', name: 'Dämon' },
  { id: 'untoter', name: 'Untoter' },
  { id: 'ork', name: 'Ork' },
];
