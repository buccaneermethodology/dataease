import { isRef, toRaw, watch } from 'vue'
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
  externalWrite: boolean
  readonly refValue: boolean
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
  const entries = new Map<PreparedPasteWrite, JournalEntry>()
  const stops: Array<() => void> = []
  let permitted = new Map<JournalEntry, unknown>()
  const consumed = new Set<JournalEntry>()
  let failureStage = 'prepare'
  const same = (left: unknown, right: unknown) => Object.is(toRaw(left), toRaw(right))
  const read = (entry: PreparedPasteWrite) => Reflect.get(entry.target, entry.key)
  try {
    // 逐键同步观察保留实际外部 ABA，许可只消费一次，不能由整段采用状态豁免。
    for (const step of prepared.steps) {
      for (const write of step.writes) {
        const entry: JournalEntry = {
          ...write,
          existed: Object.prototype.hasOwnProperty.call(write.target, write.key),
          before: read(write),
          externalWrite: false,
          refValue: isRef(write.target) && write.key === 'value'
        }
        entries.set(write, entry)
        stops.push(watch(() => read(entry), () => {
          if (permitted.has(entry) && !consumed.has(entry) && same(read(entry), permitted.get(entry)))
            consumed.add(entry)
          else entry.externalWrite = true
        }, { deep: true, flush: 'sync' }))
      }
    }
    for (const step of prepared.steps) {
      if (guard.aborted() || !prepared.isCurrentRoot()) throw new Error('paste_stale')
      if (step.writes.some(write => entries.get(write)!.externalWrite))
        throw new Error('paste_external_write')
      failureStage = step.writes.map(write => write.id).join(',')
      // 多写点 action 在调用前登记各项。method-after 异常仍能识别已生效的项。
      for (const write of step.writes) {
        journal.push(entries.get(write)!)
      }
      permitted = new Map(step.writes.map(write => [entries.get(write)!, write.next]))
      consumed.clear()
      guard.beginWrite(step.projection)
      try {
        step.apply()
        for (const write of step.writes) {
          if (!Reflect.has(write.target, write.key) || !same(read(write), write.next))
            throw new Error('paste_write_failed')
        }
      } finally {
        permitted.clear()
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
          if (entry.externalWrite || !prepared.isCurrentRoot() || !same(read(entry), entry.next)) {
            if (!same(read(entry), entry.before)) residualSlots.push(entry.id)
            continue
          }
          const priorValue = read(entry)
          const priorExisted = Object.prototype.hasOwnProperty.call(entry.target, entry.key)
          guard.beginRestore(entry, entry.before, entry.existed)
          permitted = new Map([[entry, entry.before]])
          consumed.clear()
          try {
            if (entry.existed || entry.refValue) Reflect.set(entry.target, entry.key, entry.before)
            else Reflect.deleteProperty(entry.target, entry.key)
          } finally {
            permitted.clear()
            guard.endWrite()
            // after-effect throw 仍按真实可读的前后差异登记补偿编辑。
            if (entry.persistent &&
              (!same(read(entry), priorValue) ||
                Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== priorExisted))
              documentChanged = true
          }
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
  } finally {
    stops.forEach(stop => stop())
  }
}
