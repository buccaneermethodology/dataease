import {
  createFilterPasteCleanupScope,
  retainFilterPasteCleanupReport,
  type CleanupScope,
  type CleanupReport
} from '@/custom-component/filter-copy/mvp-filter-paste-cleanup'

export type G2RenderCleanup = (() => void) & { cleanupReport?(): CleanupReport }

export interface G2RenderInstance {
  destroy(): void
}

export type G2RenderCreateResult<T extends G2RenderInstance> =
  | { kind: 'instance'; instance: T }
  | { kind: 'empty' }

export interface G2RenderScope<T extends G2RenderInstance> {
  readonly instance: T
  readonly closed: boolean
  isCurrent(): boolean
  replaceCleanup(key: string, cleanup: G2RenderCleanup): Error[]
  removeCleanup(key: string): Error[]
  dispose(): Error[]
  cleanupReport(): CleanupReport
}

export interface G2RenderAttemptOptions<T extends G2RenderInstance> {
  create(): G2RenderCreateResult<T> | Promise<G2RenderCreateResult<T>>
  isCurrent(): boolean
  setup(scope: G2RenderScope<T>): void
  render(scope: G2RenderScope<T>): void | Promise<void>
  afterRender(scope: G2RenderScope<T>): void | Promise<void>
  initialCleanups?: { key: string; cleanup: G2RenderCleanup }[]
  onCleanupErrors?(errors: Error[]): void
}

export type G2RenderAttemptResult<T extends G2RenderInstance> =
  | { status: 'ready'; scope: G2RenderScope<T>; cleanupErrors: Error[] }
  | { status: 'empty' | 'stale'; cleanupErrors: Error[] }

export class G2RenderAttemptFailure extends Error {
  readonly code: 'G2_RENDER_ATTEMPT_FAILED' | 'G2_RENDER_INSTANCE_MISSING'
  readonly originalError: unknown
  readonly cause: unknown
  readonly cleanupErrors: Error[]

  constructor(
    originalError: unknown,
    cleanupErrors: Error[],
    code: 'G2_RENDER_ATTEMPT_FAILED' | 'G2_RENDER_INSTANCE_MISSING' = 'G2_RENDER_ATTEMPT_FAILED'
  ) {
    super(
      code === 'G2_RENDER_INSTANCE_MISSING'
        ? 'G2 render attempt did not return an instance or an explicit empty result'
        : 'G2 render attempt failed'
    )
    this.name = 'G2RenderAttemptFailure'
    this.code = code
    this.originalError = originalError
    this.cause = originalError
    this.cleanupErrors = [...cleanupErrors]
  }
}

function cleanupError(error: unknown): Error {
  if (error instanceof Error) return error
  return Object.assign(new Error('G2 cleanup threw a non-Error value'), { cause: error })
}

export async function createG2RenderAttempt<T extends G2RenderInstance>(
  options: G2RenderAttemptOptions<T>
): Promise<G2RenderAttemptResult<T>> {
  const cleanups = new Map<string, CleanupScope>()
  const retired: CleanupScope[] = []
  const childReports: Array<() => CleanupReport> = []
  const instanceCleanup = createFilterPasteCleanupScope()
  const attemptErrors: Error[] = []
  let instance: T | undefined
  let closed = false
  let finished = false
  let missingInstance = false
  let cleanupSequence = 0

  const reportCleanupErrors = (errors: Error[]): Error[] => {
    if (!errors.length) return errors
    const reported = [...errors]
    try {
      options.onCleanupErrors?.([...errors])
    } catch (error) {
      reported.push(cleanupError(error))
    }
    if (!finished) attemptErrors.push(...reported)
    return reported
  }
  const cleanupReport = (): CleanupReport => {
    const reports = [
      ...[...retired, ...cleanups.values(), instanceCleanup].map(scope => scope.report()),
      ...childReports.map(read => read())
    ]
    return {
      liveness: closed ? 'invalidated' : 'live',
      terminal: closed && reports.every(report => report.terminal),
      inProgress: reports.some(report => report.inProgress),
      items: reports.flatMap(report => report.items)
    }
  }
  const dispose = (): Error[] => {
    closed = true
    const pending = [...cleanups.values()].reverse()
    cleanups.clear()
    retired.push(...pending)
    const errors: Error[] = []
    for (const scope of [...retired, instanceCleanup]) {
      const count = scope.errors().length
      scope.dispose()
      errors.push(...scope.errors().slice(count).map(cleanupError))
    }
    if (instanceCleanup.report().terminal) instance = undefined
    return errors
  }
  const removeCleanup = (key: string): Error[] => {
    const scope = cleanups.get(key)
    if (!scope) return []
    cleanups.delete(key)
    retired.push(scope)
    scope.dispose()
    return reportCleanupErrors(scope.errors().map(cleanupError))
  }
  const replaceCleanup = (key: string, cleanup: G2RenderCleanup): Error[] => {
    const errors: Error[] = []
    // 逐个接住清理时重入的新登记，外层接管前不能覆盖任何一代。
    let previous = cleanups.get(key)
    while (previous) {
      cleanups.delete(key)
      retired.push(previous)
      previous.dispose()
      errors.push(...previous.errors().map(cleanupError))
      previous = cleanups.get(key)
    }
    const scope = createFilterPasteCleanupScope()
    if (cleanup.cleanupReport)
      childReports.push(retainFilterPasteCleanupReport(() => cleanup.cleanupReport!()))
    scope.add(`g2:${key}:${++cleanupSequence}`, cleanup)
    if (closed) {
      retired.push(scope)
      scope.dispose()
      errors.push(...scope.errors().map(cleanupError))
    } else cleanups.set(key, scope)
    return reportCleanupErrors(errors)
  }
  const release = () => reportCleanupErrors(dispose())
  const terminal = (status: 'empty' | 'stale'): G2RenderAttemptResult<T> => {
    release()
    finished = true
    return { status, cleanupErrors: [...attemptErrors] }
  }
  const current = () => !closed && options.isCurrent()

  try {
    for (const initial of options.initialCleanups ?? []) {
      replaceCleanup(initial.key, initial.cleanup)
    }
    if (!current()) return terminal('stale')

    const created = await options.create()
    if (
      !created ||
      (created.kind !== 'empty' &&
        (created.kind !== 'instance' ||
          !created.instance ||
          typeof created.instance.destroy !== 'function'))
    ) {
      missingInstance = true
      throw new Error('G2 render instance is missing')
    }
    if (created.kind === 'instance') {
      instance = created.instance
      const ownedInstance = instance
      instanceCleanup.add('g2:sdk', invocation => {
        invocation.enterVendor()
        ownedInstance.destroy()
      })
    }
    if (!current()) return terminal('stale')
    if (created.kind === 'empty') return terminal('empty')

    const scope: G2RenderScope<T> = {
      instance: created.instance,
      get closed() {
        return closed
      },
      isCurrent: () => !closed && options.isCurrent(),
      replaceCleanup,
      removeCleanup,
      dispose,
      cleanupReport
    }
    options.setup(scope)
    if (!current()) return terminal('stale')
    await options.render(scope)
    if (!current()) return terminal('stale')
    await options.afterRender(scope)
    if (!current()) return terminal('stale')

    finished = true
    return { status: 'ready', scope, cleanupErrors: [...attemptErrors] }
  } catch (originalError) {
    release()
    finished = true
    throw new G2RenderAttemptFailure(
      missingInstance ? undefined : originalError,
      attemptErrors,
      missingInstance ? 'G2_RENDER_INSTANCE_MISSING' : 'G2_RENDER_ATTEMPT_FAILED'
    )
  }
}
