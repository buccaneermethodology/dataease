import type { PasteAdoptionOutcome } from '../../../src/custom-component/filter-copy/mvp-filter-paste-coordinator'

type StageFields<T> = T extends { phase: unknown }
  ? Pick<T, 'phase' | Extract<keyof T, 'restored'>>
  : never
// 两个字段分别来自合法阶段，failed 与 restore_failed 的恢复值禁止混用。
const mixed: StageFields<PasteAdoptionOutcome> = { phase: 'failed', restored: false }
void mixed
