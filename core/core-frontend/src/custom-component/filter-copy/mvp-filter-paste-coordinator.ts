import { isRef, toRaw, watch } from 'vue'
import type { CleanupReport } from './mvp-filter-paste-cleanup'

export interface PreparedPasteWrite {
  readonly id: string
  readonly target: object
  readonly key: PropertyKey
  readonly next: unknown
  readonly persistent?: boolean
  readonly canRestore?: () => boolean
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

export type ResidualOwnDocumentState = 'none' | 'changed' | 'unobservable'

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
  observed: boolean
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
  const restoreDescriptors: Array<() => void> = []
  const descriptorErrors: unknown[] = []
  const finishDescriptors = () => {
    for (const restore of restoreDescriptors.splice(0).reverse()) {
      try {
        restore()
      } catch (error) {
        descriptorErrors.push(error)
      }
    }
  }
  let permitted = new Map<JournalEntry, unknown>()
  const consumed = new Set<JournalEntry>()
  const observedNotifications = new Set<JournalEntry>()
  let failureStage = 'prepare'
  const same = (left: unknown, right: unknown) => Object.is(toRaw(left), toRaw(right))
  const read = (entry: PreparedPasteWrite) => Reflect.get(entry.target, entry.key)
  const observeWrites = (entry: JournalEntry, allowMissing: boolean) => {
    if (entry.observed) return
    // Pinia 的公开 state 才是顶层 ObjectRef 转发的写入位置。
    const state = Reflect.get(entry.target, '$state')
    const target = toRaw(
      state && Object.prototype.hasOwnProperty.call(state, entry.key) ? state : entry.target
    )
    const own = Object.getOwnPropertyDescriptor(target, entry.key)
    const inherited = entry.refValue
      ? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target), entry.key)
      : undefined
    const descriptor = own || inherited
    if ((!descriptor && !allowMissing) || own?.configurable === false) return
    let value = descriptor && 'value' in descriptor ? descriptor.value : undefined
    let assigned = false
    const get = function (this: object) {
      return descriptor?.get ? descriptor.get.call(this) : value
    }
    const set =
      descriptor && !('value' in descriptor) && !descriptor.set
        ? undefined
        : descriptor && 'value' in descriptor && descriptor.writable === false
        ? undefined
        : function (this: object, next: unknown) {
            assigned = true
            if (permitted.has(entry) && !consumed.has(entry) && same(next, permitted.get(entry)))
              consumed.add(entry)
            else entry.externalWrite = true
            if (descriptor?.set) descriptor.set.call(this, next)
            else value = next
          }
    Object.defineProperty(target, entry.key, {
      configurable: true,
      enumerable: descriptor?.enumerable ?? true,
      get,
      set
    })
    entry.observed = true
    restoreDescriptors.push(() => {
      const current = Object.getOwnPropertyDescriptor(target, entry.key)
      // 外部删除或重定义保留它的真实终态。
      if (current?.get !== get || current?.set !== set) return
      if (own) {
        Object.defineProperty(target, entry.key, 'value' in own ? { ...own, value } : own)
      } else if (inherited) {
        Reflect.deleteProperty(target, entry.key)
      } else if (!assigned) {
        Reflect.deleteProperty(target, entry.key)
      } else {
        Object.defineProperty(target, entry.key, {
          configurable: true,
          enumerable: true,
          writable: true,
          value
        })
      }
    })
  }
  try {
    // 逐键同步观察保留实际外部 ABA，许可只消费一次，不能由整段采用状态豁免。
    for (const step of prepared.steps) {
      for (const write of step.writes) {
        const entry: JournalEntry = {
          ...write,
          existed: Object.prototype.hasOwnProperty.call(write.target, write.key),
          before: read(write),
          externalWrite: false,
          refValue: isRef(write.target) && write.key === 'value',
          observed: false
        }
        entries.set(write, entry)
        observeWrites(entry, false)
        stops.push(
          watch(
            () => read(entry),
            () => {
              if (
                permitted.has(entry) &&
                !observedNotifications.has(entry) &&
                same(read(entry), permitted.get(entry))
              ) {
                observedNotifications.add(entry)
                if (!entry.observed) consumed.add(entry)
              } else entry.externalWrite = true
            },
            { flush: 'sync' }
          )
        )
      }
    }
    for (const step of prepared.steps) {
      if (guard.aborted() || !prepared.isCurrentRoot()) throw new Error('paste_stale')
      if ([...entries.values()].some(entry => entry.externalWrite))
        throw new Error('paste_external_write')
      failureStage = step.writes.map(write => write.id).join(',')
      // 多写点 action 在调用前登记各项。method-after 异常仍能识别已生效的项。
      for (const write of step.writes) {
        const entry = entries.get(write)!
        if (
          !entry.observed &&
          (Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== entry.existed ||
            !same(read(entry), entry.before))
        )
          throw new Error('paste_external_write')
        journal.push(entry)
        // 缺键仅临近实际 step 安装，准备阶段和前面的 step 保持原键集合。
        observeWrites(entry, true)
      }
      permitted = new Map(step.writes.map(write => [entries.get(write)!, write.next]))
      consumed.clear()
      observedNotifications.clear()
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
      if (guard.aborted() || [...entries.values()].some(entry => entry.externalWrite))
        throw new Error('paste_stale')
    }
    finishDescriptors()
    if (descriptorErrors.length) throw descriptorErrors[0]
    return {
      outcome: { phase: 'adopted', cleanupReports: [] } as PasteAdoptionOutcome,
      succeeded: true,
      restored: false,
      documentChanged: false,
      residualOwnDocumentState: 'none' as ResidualOwnDocumentState,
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
          const ownsTarget = entry.canRestore ? entry.canRestore() : prepared.isCurrentRoot()
          if (entry.externalWrite || !ownsTarget || !same(read(entry), entry.next)) {
            if (!same(read(entry), entry.before)) residualSlots.push(entry.id)
            continue
          }
          const priorValue = read(entry)
          const priorExisted = Object.prototype.hasOwnProperty.call(entry.target, entry.key)
          guard.beginRestore(entry, entry.before, entry.existed)
          permitted = new Map([[entry, entry.before]])
          consumed.clear()
          observedNotifications.clear()
          try {
            if (entry.existed || entry.refValue) Reflect.set(entry.target, entry.key, entry.before)
            else Reflect.deleteProperty(entry.target, entry.key)
          } finally {
            permitted.clear()
            guard.endWrite()
            // after-effect throw 仍按真实可读的前后差异登记补偿编辑。
            if (
              entry.persistent &&
              (!same(read(entry), priorValue) ||
                Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== priorExisted)
            )
              documentChanged = true
          }
          if (
            !same(read(entry), entry.before) ||
            (!entry.refValue &&
              Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== entry.existed)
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
    finishDescriptors()
    errors.push(...descriptorErrors)
    if (descriptorErrors.length) residualSlots.push('property-observer')
    // 补偿过程改变过文档，与终态仍残留本次自有编辑是两个独立事实。
    let residualOwnDocumentState: ResidualOwnDocumentState = 'none'
    for (const entry of journal) {
      if (!entry.persistent || entry.externalWrite || !prepared.isCurrentRoot()) continue
      try {
        if (
          !same(read(entry), entry.before) ||
          (!entry.refValue &&
            Object.prototype.hasOwnProperty.call(entry.target, entry.key) !== entry.existed)
        ) {
          residualOwnDocumentState = 'changed'
          if (!residualSlots.includes(entry.id)) residualSlots.push(entry.id)
        }
      } catch (error) {
        // 同root且无该键外写记录，读失败仍保留未知残余及原异常。
        errors.push(error)
        if (residualOwnDocumentState === 'none') residualOwnDocumentState = 'unobservable'
        if (!residualSlots.includes(entry.id)) residualSlots.push(entry.id)
      }
    }
    const restored = residualSlots.length === 0 && !guard.aborted()
    return {
      outcome: restored
        ? ({ phase: 'failed', failureStage, restored: true } as const)
        : ({ phase: 'restore_failed', failureStage, restored: false, residualSlots } as const),
      succeeded: false,
      restored,
      documentChanged,
      residualOwnDocumentState,
      currentRoot: prepared.isCurrentRoot(),
      errors
    }
  } finally {
    stops.forEach(stop => stop())
    finishDescriptors()
  }
}
