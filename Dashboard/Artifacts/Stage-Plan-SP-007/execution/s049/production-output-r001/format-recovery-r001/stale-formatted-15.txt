export type CleanupCompletion =
  | 'pending'
  | 'released'
  | 'api_returned'
  | 'retryable_failed'
  | 'exhausted'
  | 'partial_unknown'
  | 'unconfirmed_async'

export interface CleanupItemReport {
  readonly id: string
  readonly attempts: number
  readonly callEntered: boolean
  readonly completion: CleanupCompletion
  readonly firstErrorCode?: string
  readonly errorCode?: string
}

export interface CleanupReport {
  readonly liveness: 'live' | 'invalidated'
  readonly terminal: boolean
  readonly inProgress: boolean
  readonly items: readonly CleanupItemReport[]
  readonly reportingFailed?: boolean
}

export interface CleanupInvocation {
  // 必须紧邻真实 vendor 调用。进入 vendor 后抛错不再重放未知内部副作用。
  enterVendor(): void
}

export interface CleanupScope {
  add(id: string, release: (invocation: CleanupInvocation) => void, asyncVendor?: boolean): void
  dispose(): CleanupReport
  report(): CleanupReport
  errors(): unknown[]
}

export type CleanupCallback = (() => CleanupReport) & { cleanupReport(): CleanupReport }
export const filterPasteCleanupCallback = (scope: CleanupScope): CleanupCallback =>
  Object.assign(() => scope.dispose(), { cleanupReport: () => scope.report() })

export function retainFilterPasteCleanupReport(read: () => CleanupReport): () => CleanupReport {
  let reader: (() => CleanupReport) | null = read
  let latest: CleanupReport = { liveness: 'live', terminal: false, inProgress: false, items: [] }
  let scheduled = false
  const refresh = () => {
    try {
      latest = reader!()
      if (latest.terminal) reader = null
    } catch {
      latest = { ...latest, terminal: false, reportingFailed: true }
      reader = null
    }
  }
  const snapshot = () => {
    if (!reader) return latest
    refresh()
    if (reader && latest.liveness === 'invalidated' && !scheduled) {
      scheduled = true
      queueMicrotask(() => {
        // 子 scope 的唯一最终轮已排在本回读之前。读后只保留终态标量。
        scheduled = false
        if (reader) refresh()
      })
    }
    return latest
  }
  return snapshot
}

export function mergeFilterPasteCleanupReports(reports: readonly CleanupReport[]): CleanupReport {
  return {
    liveness: reports.every(report => report.liveness === 'invalidated') ? 'invalidated' : 'live',
    terminal: reports.every(report => report.terminal),
    inProgress: reports.some(report => report.inProgress),
    items: reports.flatMap(report => report.items),
    ...(reports.some(report => report.reportingFailed) ? { reportingFailed: true } : {})
  }
}

type CleanupItem = {
  id: string
  attempts: number
  callEntered: boolean
  completion: CleanupCompletion
  release: ((invocation: CleanupInvocation) => void) | null
  asyncVendor: boolean
  firstError?: unknown
  error?: unknown
  failed: boolean
  roundFailed: boolean
}

// 报告只含职责与类别。异常对象仅供既有内部 Error[] 调用方读取。
export function createFilterPasteCleanupScope(): CleanupScope {
  const items: CleanupItem[] = []
  let closed = false
  let running = false
  let queued = false
  const canRun = (item: CleanupItem) =>
    item.completion === 'pending' || item.completion === 'retryable_failed'
  const report = (): CleanupReport => ({
    liveness: closed ? 'invalidated' : 'live',
    terminal: closed && !items.some(canRun),
    inProgress: running,
    items: items.map(item => ({
      id: item.id,
      attempts: item.attempts,
      callEntered: item.callEntered,
      completion: item.completion,
      ...(item.failed ? { firstErrorCode: 'cleanup_failed' } : {}),
      ...(item.roundFailed ? { errorCode: 'cleanup_failed' } : {})
    }))
  })
  const dispose = (): CleanupReport => {
    closed = true
    if (running) return report()
    running = true
    items.forEach(item => {
      item.roundFailed = false
    })
    // 快照避免清理回调中新登记资源使本轮无限增长。
    for (const item of [...items]) {
      if (!canRun(item)) continue
      item.attempts++
      item.error = undefined
      item.roundFailed = false
      try {
        item.release?.({ enterVendor: () => (item.callEntered = true) })
        item.completion = item.callEntered
          ? item.asyncVendor
            ? 'unconfirmed_async'
            : 'api_returned'
          : 'released'
      } catch (error) {
        if (!item.failed) item.firstError = error
        item.failed = true
        item.roundFailed = true
        item.error = error
        item.completion = item.callEntered
          ? 'partial_unknown'
          : item.attempts < 2
          ? 'retryable_failed'
          : 'exhausted'
      }
      if (!canRun(item)) item.release = null
    }
    running = false
    const failed = items.filter(item => item.roundFailed)
    if (failed.length) {
      try {
        console.warn('filter_paste_cleanup_failed', {
          code: 'cleanup_failed',
          items: failed.map(item => ({
            id: item.id,
            attempts: item.attempts,
            completion: item.completion
          }))
        })
      } catch {
        // 报告失败不改变清理状态，也不跳过有限重试调度。
      }
    }
    if (items.some(canRun) && !queued) {
      queued = true
      queueMicrotask(() => {
        queued = false
        dispose()
      })
    }
    return report()
  }
  return {
    add(id, release, asyncVendor = false) {
      items.push({
        id,
        release,
        asyncVendor,
        attempts: 0,
        callEntered: false,
        completion: 'pending',
        failed: false,
        roundFailed: false
      })
      // 晚到资源沿同一 owner 退役，不重新激活该 scope。
      if (closed && !running) dispose()
    },
    dispose,
    report,
    errors: () => items.flatMap(item => (item.failed ? [item.firstError] : []))
  }
}

export function notifyFilterPasteSubscribers(listeners: ReadonlySet<() => void>, channel: string) {
  // 本次通知有界。回调中的新增订阅在下一次通知收到，退订不改本次快照。
  Array.from(listeners).forEach((listener, index) => {
    try {
      listener()
    } catch {
      try {
        console.warn('filter_paste_notification_failed', {
          channel,
          index,
          code: 'listener_failed'
        })
      } catch {
        // 诊断失败也不阻止后续订阅。
      }
    }
  })
}

export function retireFilterPasteHandle(handle: { dispose(): unknown } | undefined) {
  if (!handle) return
  try {
    handle.dispose()
  } catch {
    try {
      console.warn('filter_paste_cleanup_failed', { code: 'dispose_failed' })
    } catch {
      // 退役不能改变已结算结果。
    }
  }
}
