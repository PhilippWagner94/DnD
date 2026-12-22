import type { ErzaehlEintrag, Wurf } from './typen';

// Gemeinsamer Verlauf (Wunsch Philipp 22.12.): Erzählung und Würfe in einer Liste, neueste zuerst.

export type VerlaufEintrag = { zeit: string; id: string } & ({ art: 'erzaehlung'; e: ErzaehlEintrag } | { art: 'wurf'; w: Wurf });

export function verlaufMischen(erzaehlung: ErzaehlEintrag[], wuerfe: Wurf[]): VerlaufEintrag[] {
  return [
    ...erzaehlung.map((e) => ({ art: 'erzaehlung' as const, zeit: e.zeit, id: e.id, e })),
    ...wuerfe.map((w) => ({ art: 'wurf' as const, zeit: w.zeit, id: w.id, w })),
  ].sort((a, b) => b.zeit.localeCompare(a.zeit) || b.id.localeCompare(a.id));
}
