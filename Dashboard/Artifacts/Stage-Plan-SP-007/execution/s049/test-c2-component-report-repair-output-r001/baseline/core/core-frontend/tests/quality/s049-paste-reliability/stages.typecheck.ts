import type { PasteAdoptionOutcome } from '../../../src/custom-component/filter-copy/mvp-filter-paste-coordinator'

// 仅投影阶段与恢复字段，使其他有效载荷字段不会掩盖阶段约束。
type StageFields<T> = T extends { phase: unknown }
  ? Pick<T, 'phase' | Extract<keyof T, 'restored'>>
  : never
type OutcomeStage = StageFields<PasteAdoptionOutcome>
const prepared: OutcomeStage = { phase: 'prepared' }
const adopting: OutcomeStage = { phase: 'adopting' }
const adopted: OutcomeStage = { phase: 'adopted' }
const failed: OutcomeStage = { phase: 'failed', restored: true }
const restoreFailed: OutcomeStage = { phase: 'restore_failed', restored: false }
const retired: OutcomeStage = { phase: 'retired' }
void [prepared, adopting, adopted, failed, restoreFailed, retired]
