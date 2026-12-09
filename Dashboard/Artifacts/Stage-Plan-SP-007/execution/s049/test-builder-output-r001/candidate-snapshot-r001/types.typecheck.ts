import type { PasteAdoptionOutcome } from '../../../src/custom-component/filter-copy/mvp-filter-paste-coordinator'

type StageFields<T> = T extends { phase: unknown }
  ? Pick<T, 'phase' | Extract<keyof T, 'restored'>>
  : never
// 各字段分别属于合法阶段，此最小反例只混用了阶段。
const mixed: StageFields<PasteAdoptionOutcome> = { phase: 'adopted', restored: true }
void mixed
