import { toRaw } from 'vue'
import type { CleanupReport } from './mvp-filter-paste-cleanup'

export interface PreparedPasteWrite {
  readonly id: string
  readonly target: object
  readonly key: PropertyKey
  readonly next: unknown
  readonly persistent?: boolean
}

export interface PreparedPasteStep {
  readonly writes: readonly PreparedPasteWrite[]
  readonly apply: () => void
  readonly projection: unknown
}

export interface PreparedPastePackage {
  readonly steps: readonly PreparedPasteStep[]
  readonly isCurrentRoot: () => boolean
}

export type PasteAdoptionOutcome =
  | { phase: 'prepared'; package: PreparedPastePackage }
  | { phase: 'adopting' }
  | { phase: 'adopted'; cleanupReports: readonly CleanupReport[] }
  | { phase: 'failed'; failureStage: string; restored: true }
  | { phase: 'restore_failed'; failureStage: string; restored: false; residualSlots: string[] }
  | { phase: 'retired'; cleanupReports: readonly CleanupReport[] }

interface JournalEntry extends PreparedPasteWrite {
  readonly existed: boolean
  readonly before: unknown
}

const snapshotQueues = new WeakMap<object, string[]>()
export function withFilterPasteSnapshotQueue<T>(token: object, queue: string[], run: () => T): T {
  snapshotQueues.set(token, queue)
  try {
    return run()
  } finally {
    snapshotQueues.delete(token)
  }
}
export const filterPasteSnapshotQueue = (token: object) => snapshotQueues.get(token)

export function adoptPreparedFilterPaste(
  prepared: PreparedPastePackage,
  guard: {
    beginWrite(projection: unknown): void
    endWrite(): void
    aborted(): boolean
    beginCompensation(): void
    endCompensation(): void
    beginRestore(write: PreparedPasteWrite, before: unknown, existed: boolean): void
  }
) {
  const journal: JournalEntry[] = []
  let failureStage = 'prepare'
  const same = (left: unknown, right: unknown) => Object.is(toRaw(left), toRaw(right))
  const read = (entry: PreparedPasteWrite) => Reflect.get(entry.target, entry.key)
  try {
    for (const step of prepared.steps) {
      if (guard.aborted() || !prepared.isCurrentRoot()) throw new Error('paste_stale')
      failureStage = step.writes.map(write => write.id).join(',')
      // 多写点 action 在调用前登记各项。method-after 异常仍能识别已生效的项。
      for (const write of step.writes) {
        journal.push({
          ...write,
          existed: Object.prototype.hasOwnProperty.call(write.target, write.key),
          before: read(write)
        })
      }
      guard.beginWrite(step.projection)
      try {
        step.apply()
      } finally {
        guard.endWrite()
      }
      if (guard.aborted()) throw new Error('paste_stale')
    }
    return {
      outcome: { phase: 'adopted', cleanupReports: [] } as PasteAdoptionOutcome,
      succeeded: true,
      restored: false,
      documentChanged: false,
      currentRoot: prepared.isCurrentRoot(),
      errors: [] as unknown[]
    }
  } catch (primaryError) {
    const residualSlots: string[] = []
    const errors: unknown[] = [primaryError]
    let documentChanged = false
    guard.beginCompensation()
    try {
      for (const entry of journal.reverse()) {
        try {
          // 新 owner 和同键外部值各自受保护，其余仍属本次的项继续补偿。
          if (!prepared.isCurrentRoot() || !same(read(entry), entry.next)) {
            if (!same(read(entry), entry.before)) residualSlots.push(entry.id)
            continue
          }
          const changed = !same(read(entry), entry.before) || !entry.existed
          guard.beginRestore(entry, entry.before, entry.existed)
          try {
            if (entry.existed) Reflect.set(entry.target, entry.key, entry.before)
            else Reflect.deleteProperty(entry.target, entry.key)
          } finally {
            guard.endWrite()
          }
          if (changed && entry.persistent) documentChanged = true
          if (
            !same(read(entry), entry.before) ||
            Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== entry.existed
          )
            residualSlots.push(entry.id)
        } catch (error) {
          errors.push(error)
          residualSlots.push(entry.id)
        }
      }
    } finally {
      guard.endCompensation()
    }
    const restored = residualSlots.length === 0 && !guard.aborted()
    return {
      outcome: restored
        ? ({ phase: 'failed', failureStage, restored: true } as const)
        : ({ phase: 'restore_failed', failureStage, restored: false, residualSlots } as const),
      succeeded: false,
      restored,
      documentChanged,
      currentRoot: prepared.isCurrentRoot(),
      errors
    }
  }
}
