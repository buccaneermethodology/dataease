import CryptoJS from 'crypto-js/crypto-js'
import { prepareQuerySingleSelectCarrier } from './query-single-select-carrier'
import type { ResidualOwnDocumentState } from './mvp-filter-paste-coordinator'

import type { CanvasSaveActivation, CanvasSaveTuple } from '../../utils/canvasSaveActivation'

type JsonRecord = Record<string, unknown>

const isRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isJson = (value: unknown, seen = new WeakSet<object>()): boolean => {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value !== 'object' || seen.has(value)) return false
  seen.add(value)
  try {
    if (Array.isArray(value)) {
      const keys = Reflect.ownKeys(value)
      if (keys.length !== value.length + 1 || !keys.includes('length')) return false
      for (let index = 0; index < value.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index))
        if (
          !descriptor ||
          !descriptor.enumerable ||
          !('value' in descriptor) ||
          !isJson(descriptor.value, seen)
        )
          return false
      }
      return true
    }
    if (Object.getPrototypeOf(value) !== Object.prototype) return false
    return Reflect.ownKeys(value).every(key => {
      if (typeof key !== 'string') return false
      const descriptor = Object.getOwnPropertyDescriptor(value, key)
      return (
        !!descriptor &&
        descriptor.enumerable &&
        'value' in descriptor &&
        isJson(descriptor.value, seen)
      )
    })
  } finally {
    seen.delete(value)
  }
}

const clone = <T>(value: T): T => {
  if (value instanceof Date) return new Date(value.getTime()) as T
  if (Array.isArray(value)) return value.map(item => clone(item)) as T
  if (isRecord(value)) {
    const output: JsonRecord = {}
    Object.entries(value).forEach(([key, item]) => {
      Object.defineProperty(output, key, {
        configurable: true,
        enumerable: true,
        value: clone(item),
        writable: true
      })
    })
    return output as T
  }
  return value
}

const exactKeys = (value: JsonRecord, keys: string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))

const fail = (reason: string) => ({ ok: false as const, reason })

/** Produces detached design/runtime projections without minting authority or publishing state. */
export const prepareConfirmation = (input: unknown) => {
  if (
    !isRecord(input) ||
    !isJson(input) ||
    !exactKeys(input, [
      'queryRoot',
      'outerRoot',
      'componentId',
      'revision',
      'expectedRevision',
      'commitId'
    ])
  )
    return fail('INVALID_INPUT')
  if (
    !Number.isSafeInteger(input.revision) ||
    (input.revision as number) < 0 ||
    input.revision !== input.expectedRevision
  )
    return fail('STALE_PREPARE')
  if (
    typeof input.componentId !== 'string' ||
    !input.componentId ||
    typeof input.commitId !== 'string' ||
    !input.commitId ||
    !Array.isArray(input.outerRoot) ||
    !input.outerRoot.every(isRecord)
  )
    return fail('INVALID_INPUT')

  const carrier = prepareQuerySingleSelectCarrier(input.queryRoot)
  if (carrier.ok === false) return fail(carrier.reason)
  const matches = input.outerRoot.filter(item => isRecord(item) && item.id === input.componentId)
  if (matches.length !== 1)
    return fail(matches.length ? 'AMBIGUOUS_COMPONENT' : 'COMPONENT_NOT_FOUND')
  if (matches[0].component !== 'VQuery' || matches[0].innerType !== 'VQuery')
    return fail('INVALID_TARGET')

  const project = (payload: JsonRecord) => {
    const root = clone(input.outerRoot) as JsonRecord[]
    const target = root.find(item => item.id === input.componentId)!
    target.propValue = clone(payload.propValue)
    target.cascade = clone(payload.cascade)
    return root
  }
  return {
    ok: true as const,
    value: {
      revision: input.revision,
      commitId: input.commitId,
      designRoot: project(carrier.value.design),
      runtimeRoot: project(carrier.value.runtime)
    }
  }
}

const canonical = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (isRecord(value))
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`
  return JSON.stringify(value)
}

const cleanComponentData = (components: JsonRecord[]) =>
  components
    .filter(component => component.component !== 'GroupArea')
    .map(component => {
      if (component.component === 'UserView') component.linkageFilters = []
      if (component.component === 'Group' && Array.isArray(component.propValue))
        component.propValue.forEach(child => {
          if (isRecord(child)) child.linkageFilters = []
        })
      if (component.component === 'DeTabs' && Array.isArray(component.propValue))
        component.propValue.forEach(tab => {
          if (isRecord(tab) && Array.isArray(tab.componentData))
            tab.componentData.forEach(child => {
              if (isRecord(child)) child.linkageFilters = []
            })
        })
      return component
    })

/** Captures a complete detached save intent; it never sends requests or clears dirty state. */
export const captureSave = (input: unknown) => {
  const keys = [
    'componentData',
    'canvasStyleData',
    'canvasViewInfo',
    'appData',
    'queryDesignOverlay',
    'dvInfo',
    'checkVersion',
    'contentId'
  ]
  if (!isRecord(input) || !isJson(input) || !exactKeys(input, keys)) return fail('INVALID_INPUT')
  if (
    !Array.isArray(input.componentData) ||
    !input.componentData.every(isRecord) ||
    !isRecord(input.dvInfo) ||
    typeof input.contentId !== 'string' ||
    !input.contentId
  )
    return fail('INVALID_INPUT')

  const components = clone(input.componentData) as JsonRecord[]
  if (input.queryDesignOverlay !== null) {
    const overlay = input.queryDesignOverlay
    if (
      !isRecord(overlay) ||
      !exactKeys(overlay, ['componentId', 'commitId', 'propValue', 'cascade']) ||
      typeof overlay.componentId !== 'string' ||
      !overlay.componentId ||
      typeof overlay.commitId !== 'string' ||
      !overlay.commitId ||
      !Array.isArray(overlay.propValue) ||
      !Array.isArray(overlay.cascade)
    )
      return fail('INVALID_INPUT')
    const targets = components.filter(component => component.id === overlay.componentId)
    if (targets.length !== 1)
      return fail(targets.length ? 'AMBIGUOUS_COMPONENT' : 'COMPONENT_NOT_FOUND')
    targets[0].propValue = clone(overlay.propValue)
    targets[0].cascade = clone(overlay.cascade)
  }

  const dvInfo = clone(input.dvInfo) as JsonRecord
  if (Object.hasOwn(dvInfo, 'name') && typeof dvInfo.name !== 'string') return fail('INVALID_NAME')
  if (typeof dvInfo.name === 'string') {
    dvInfo.name = dvInfo.name.trim()
    if (!dvInfo.name || (dvInfo.name as string).length > 64) return fail('INVALID_NAME')
  }
  const componentData = cleanComponentData(components)
  const canvasInfo = {
    canvasStyleData: JSON.stringify(clone(input.canvasStyleData)),
    componentData: JSON.stringify(componentData),
    canvasViewInfo: clone(input.canvasViewInfo),
    appData: clone(input.appData),
    ...dvInfo,
    checkVersion: clone(input.checkVersion),
    contentId: input.contentId,
    watermarkInfo: null
  }
  const method = dvInfo.id && dvInfo.optType !== 'copy' ? 'updateCanvas' : 'saveCanvas'
  const digestPayload = clone(canvasInfo)
  delete digestPayload.contentId
  delete digestPayload.checkVersion
  return {
    ok: true as const,
    value: {
      method,
      targetId: dvInfo.id ?? null,
      optType: dvInfo.optType ?? null,
      appCanvasNameCheck: input.appData
        ? {
            datasetFolderPid: dvInfo.datasetFolderPid,
            datasetFolderName: dvInfo.datasetFolderName
          }
        : null,
      dvNameCheck:
        method === 'updateCanvas'
          ? { opt: 'edit', nodeType: 'leaf', name: dvInfo.name, type: dvInfo.type, id: dvInfo.id }
          : null,
      payload: canvasInfo,
      intentDigest: CryptoJS.SHA256(canonical(digestPayload)).toString()
    }
  }
}

/** Only known shapes outside this narrow carrier use ordinary configuration. */
export function classifyQuerySingleSelectConfirmationShape(queryRoot: unknown, queryCount: number) {
  if (!isRecord(queryRoot) || !Array.isArray(queryRoot.propValue))
    return 'managed_candidate' as const
  const publicShapeInvalid = queryRoot.propValue.some(
    condition =>
      !isRecord(condition) ||
      typeof condition.displayType !== 'string' ||
      !['0', '1', '2', '5', '7', '8', '9', '22'].includes(condition.displayType) ||
      (isRecord(condition.field) &&
        (typeof condition.field.deType !== 'number' ||
          ![0, 1, 2, 3, 4, 5, 6, 7].includes(condition.field.deType)))
  )
  if (publicShapeInvalid) return 'managed_candidate' as const
  if (queryCount !== 1 || queryRoot.propValue.length !== 1) return 'legacy_shape' as const
  const condition = queryRoot.propValue[0]
  if (!isRecord(condition)) return 'managed_candidate' as const
  if (
    (Array.isArray(queryRoot.cascade) && queryRoot.cascade.length > 0) ||
    condition.multiple === true ||
    (typeof condition.displayType === 'string' &&
      ['1', '2', '5', '7', '8', '9', '22'].includes(condition.displayType)) ||
    (isRecord(condition.field) &&
      typeof condition.field.deType === 'number' &&
      [1, 2, 3, 4, 5, 6, 7].includes(condition.field.deType))
  )
    return 'legacy_shape' as const
  return 'managed_candidate' as const
}

/**
 * Creates an instance-private owner for one eligible dashboard creation session.
 * Serialized component JSON is deliberately never sufficient to reconstruct this owner.
 */
export const createQuerySingleSelectLifecycleOwner = () => {
  type Session = {
    epoch: string
    phase: 'open' | 'publishing' | 'unmanaged'
    revision: number
    commitId: string
    tokenGeneration: number
    editGeneration: number
    saveSeq: number
    lastAckSeq: number
    dirty: boolean
    saveOrderUncertain: boolean
    targetId: unknown
    saveActive: boolean
    scope: string | null
    scopeGeneration: number
    scopeIdentity: string | null
  }
  type Capsule = {
    epoch: string
    revision: number
    commitId: string
    componentId: string
    designRoot: JsonRecord[]
    rawComponent: object
  }
  type SaveToken = {
    epoch: string
    seq: number
    revision: number
    commitId: string
    tokenGeneration: number
    applicationGeneration: number
    applicationTuple: CanvasSaveTuple
    scope: string
    optType: unknown
    editGeneration: number
    targetId: unknown
    method: string
    intentDigest: string
    payload: JsonRecord
    appCanvasNameCheck: JsonRecord | null
    dvNameCheck: JsonRecord | null
    sent: boolean
    unknownReason?: string
    isCreate: boolean
  }
  type PasteEdit = {
    owner: Session | null
    before: Session | null
    externalVersion: number
    saveVersion: number
    ownDelta: number
    consumed: boolean
    active: boolean
  }
  const pasteEdits = new WeakMap<object, PasteEdit>()
  let externalEditVersion = 0
  let saveFactsVersion = 0
  const markDocumentEdited = (token?: object) => {
    const edit = token && pasteEdits.get(token)
    const own = edit?.active && !edit.consumed && edit.owner === session
    if (own) edit.consumed = true
    else externalEditVersion++
    if (!session?.saveActive) return false
    session.editGeneration += 1
    session.dirty = true
    if (own) edit.ownDelta++
    return true
  }
  const capsules = new WeakMap<object, Capsule>()
  const manifests = new WeakMap<object, { epoch: string; capsule: Capsule }>()
  const preparedCapsules = new WeakMap<object, { epoch: string; capsule: Capsule }>()
  const pending = new Map<number, SaveToken>()
  const unknown = new Map<number, SaveToken>()
  let session: Session | null = null
  let currentCapsule: Capsule | null = null
  let currentComponent: object | null = null
  const overlappingScopes = new Set<string>()
  let epochSequence = 0
  let saveSequence = 0
  const archivedAcks = new Map<number, { resourceId: unknown; scope: string }>()
  const defaultActivation = (): CanvasSaveActivation => ({
    generation: 0,
    tuple: [null, null, null, null, null]
  })
  const scopeFor = (dvInfo: JsonRecord, application: CanvasSaveActivation) =>
    canonical({
      id: dvInfo.id ?? null,
      type: dvInfo.type ?? null,
      optType: dvInfo.optType === 'copy' ? 'copy' : null,
      pid: dvInfo.id != null && dvInfo.optType !== 'copy' ? null : dvInfo.pid ?? null,
      uid: application.tuple[3],
      oid: application.tuple[4]
    })
  const scopeIdentityFor = (dvInfo: JsonRecord, application: CanvasSaveActivation) =>
    scopeFor({ ...dvInfo, pid: null }, application)
  const resolveScope = (dvInfo: JsonRecord, application: CanvasSaveActivation) => {
    const identity = scopeIdentityFor(dvInfo, application)
    // A generation revokes application, not the recorded origin of an unresolved intent.
    const unresolvedOrigin = [...pending.values(), ...unknown.values()].find(
      token =>
        scopeIdentityFor(token.payload, {
          generation: token.applicationGeneration,
          tuple: token.applicationTuple
        }) === identity
    )
    if (unresolvedOrigin) return unresolvedOrigin.scope
    if (session?.scope && session.scopeIdentity === identity) return session.scope
    return scopeFor(dvInfo, application)
  }
  const hasPendingInScope = (scope: string) =>
    [...pending.values()].some(token => token.scope === scope)
  const hasUnknownInScope = (scope: string) =>
    [...unknown.values()].some(token => token.scope === scope)
  const retireScopeOverlap = (scope: string) => {
    if (!hasPendingInScope(scope) && !hasUnknownInScope(scope)) overlappingScopes.delete(scope)
  }
  const lastAckInScope = (scope: string) =>
    [...archivedAcks.entries()].reduce(
      (seq, [candidate, ack]) => (ack.scope === scope ? Math.max(seq, candidate) : seq),
      0
    )
  const sameApplication = (token: SaveToken, application?: CanvasSaveActivation) =>
    !application ||
    (token.applicationGeneration === application.generation &&
      token.applicationTuple.every((value, index) => value === application.tuple[index]))
  const activeToken = (token: unknown) => {
    if (!isRecord(token) || !Number.isSafeInteger(token.seq)) return undefined
    const active = pending.get(token.seq as number)
    return active &&
      active.epoch === token.epoch &&
      active.intentDigest === token.intentDigest &&
      active.applicationGeneration === token.applicationGeneration
      ? active
      : undefined
  }
  const exitQueryCapability = () => {
    if (!session) return
    session.phase = 'unmanaged'
    session.tokenGeneration += 1
    currentCapsule = null
    currentComponent = null
  }

  const failQueryCapability = () => {
    if (!session) return
    session.editGeneration += 1
    session.dirty = true
    exitQueryCapability()
  }

  const invalidate = () => {
    if (!session) return
    exitQueryCapability()
    session.saveActive = false
    if (unknown.size > 0) session.dirty = true
  }
  const usable = () => !!session && session.phase === 'open'
  const isQueryComponent = (value: unknown): value is JsonRecord =>
    isRecord(value) && value.component === 'VQuery' && value.innerType === 'VQuery'

  return {
    beginSession(context: unknown, application?: CanvasSaveActivation, dvInfo?: JsonRecord) {
      if (
        !isRecord(context) ||
        context.resourceId != null ||
        context.isTemplate !== false ||
        context.createInitCompleted !== true ||
        context.rootEmpty !== true
      )
        return fail('INELIGIBLE_SOURCE')
      const nextScope = application && dvInfo ? resolveScope(dvInfo, application) : session?.scope
      if ([...unknown.values()].some(token => !nextScope || token.scope === nextScope))
        return fail('OUTCOME_UNKNOWN_PRESERVED')
      if (session && session.phase !== 'unmanaged') return fail('SESSION_ALREADY_STARTED')
      currentCapsule = null
      currentComponent = null
      session = {
        epoch: `qss-${++epochSequence}`,
        phase: 'open',
        revision: 0,
        commitId: 'initial',
        tokenGeneration: 0,
        editGeneration: 0,
        saveSeq: 0,
        lastAckSeq: 0,
        dirty: false,
        saveOrderUncertain: false,
        targetId: null,
        saveActive: true,
        scope: nextScope ?? null,
        scopeGeneration: application?.generation ?? 0,
        scopeIdentity: application && dvInfo ? scopeIdentityFor(dvInfo, application) : null
      }
      return { ok: true as const, epoch: session.epoch }
    },

    registerPending(component: unknown, topLevelCount: number) {
      if (!usable()) return fail('UNMANAGED_SESSION')
      if (!isQueryComponent(component) || topLevelCount !== 1) {
        failQueryCapability()
        return fail('INVALID_TARGET')
      }
      currentComponent = component
      return { ok: true as const, epoch: session!.epoch }
    },

    prepareConfirmation(input: unknown) {
      if (!usable() || !currentComponent || !isRecord(input)) return fail('UNMANAGED_SESSION')
      if (input.component !== currentComponent) return fail('STALE_COMPONENT')
      const prepared = prepareConfirmation({
        queryRoot: input.queryRoot,
        outerRoot: input.outerRoot,
        componentId: input.componentId,
        revision: session!.revision,
        expectedRevision: input.expectedRevision,
        commitId: session!.commitId
      })
      if (!prepared.ok) return prepared
      const target = prepared.value.designRoot.find(item => item.id === input.componentId)
      if (!target || !isQueryComponent(target)) return fail('INVALID_TARGET')
      const capsule: Capsule = {
        epoch: session!.epoch,
        revision: session!.revision + 1,
        commitId: String(input.nextCommitId || `commit-${session!.revision + 1}`),
        componentId: String(input.componentId),
        designRoot: prepared.value.designRoot,
        rawComponent: target
      }
      const result = { ok: true as const, value: prepared.value }
      preparedCapsules.set(result, { epoch: session!.epoch, capsule })
      return result
    },

    commitConfirmation(
      prepared: unknown,
      expectedRevision: number,
      callbacks: {
        replaceRoot: (root: JsonRecord[]) => void
        select: (component: JsonRecord) => void
        publishEvents: () => void
      }
    ) {
      if (!usable() || !isRecord(prepared)) return fail('UNMANAGED_SESSION')
      const binding = preparedCapsules.get(prepared)
      if (
        !binding ||
        binding.epoch !== session!.epoch ||
        expectedRevision !== session!.revision ||
        binding.capsule.revision !== session!.revision + 1
      )
        return fail('STALE_PREPARE')
      const nextRoot = binding.capsule.designRoot
      const nextComponent = nextRoot.find(item => item === binding.capsule.rawComponent)
      if (!nextComponent) return fail('INVALID_CANDIDATE')
      session!.phase = 'publishing'
      session!.tokenGeneration += 1
      try {
        callbacks.replaceRoot(nextRoot)
        callbacks.select(nextComponent)
      } catch (error) {
        failQueryCapability()
        throw error
      }
      const nextCapsule = { ...binding.capsule, rawComponent: nextComponent }
      capsules.set(nextComponent, nextCapsule)
      currentCapsule = nextCapsule
      currentComponent = nextComponent
      session!.revision = nextCapsule.revision
      session!.commitId = nextCapsule.commitId
      session!.phase = 'open'
      session!.dirty = true
      session!.editGeneration += 1
      try {
        callbacks.publishEvents()
      } catch (error) {
        failQueryCapability()
        throw error
      }
      return { ok: true as const, revision: session!.revision, commitId: session!.commitId }
    },

    readDesign(component: unknown) {
      if (
        !usable() ||
        !component ||
        typeof component !== 'object' ||
        component !== currentComponent
      )
        return fail('UNMANAGED_SESSION')
      const capsule = capsules.get(component as object) || currentCapsule
      if (
        !capsule ||
        capsule.epoch !== session!.epoch ||
        capsule.revision !== session!.revision ||
        capsule.commitId !== session!.commitId
      )
        return fail('STALE_CAPSULE')
      return { ok: true as const, value: clone(capsule.designRoot) }
    },

    recordManifest(rawSnapshot: unknown, actuallyAppended: boolean) {
      if (!usable() || !actuallyAppended || !rawSnapshot || typeof rawSnapshot !== 'object')
        return false
      if (
        !currentCapsule ||
        currentCapsule.epoch !== session!.epoch ||
        !isRecord(rawSnapshot) ||
        !Array.isArray(rawSnapshot.componentData) ||
        !rawSnapshot.componentData.every(isRecord)
      )
        return false
      const designComponent = currentCapsule.designRoot.find(
        component => component.id === currentCapsule!.componentId
      )
      const historyRoot = clone(rawSnapshot.componentData) as JsonRecord[]
      const historyTargets = historyRoot.filter(
        component => component.id === currentCapsule!.componentId
      )
      if (!designComponent || historyTargets.length !== 1) return false
      historyTargets[0].propValue = clone(designComponent.propValue)
      historyTargets[0].cascade = clone(designComponent.cascade)
      manifests.set(rawSnapshot as object, {
        epoch: session!.epoch,
        capsule: {
          ...currentCapsule,
          designRoot: historyRoot,
          rawComponent: historyTargets[0]
        }
      })
      return true
    },

    prepareHistory(rawSnapshot: unknown, currentDvInfo: unknown) {
      if (!usable() || !rawSnapshot || typeof rawSnapshot !== 'object')
        return fail('UNMANAGED_SESSION')
      if (!isRecord(rawSnapshot) || !isRecord(currentDvInfo)) return fail('INVALID_HISTORY')
      const snapshot = clone(rawSnapshot) as JsonRecord
      const dvInfo = isRecord(snapshot.dvInfo) ? snapshot.dvInfo : {}
      ;['id', 'pid', 'dataState', 'contentId'].forEach(key => {
        if (Object.hasOwn(currentDvInfo, key)) dvInfo[key] = clone(currentDvInfo[key])
      })
      snapshot.dvInfo = dvInfo
      const manifest = manifests.get(rawSnapshot as object)
      if (!manifest || manifest.epoch !== session!.epoch) {
        failQueryCapability()
        return {
          ok: false as const,
          reason: 'MANIFEST_UNAVAILABLE',
          fallback: snapshot
        }
      }
      const restoredRoot = clone(manifest.capsule.designRoot)
      snapshot.componentData = restoredRoot
      return {
        ok: true as const,
        value: snapshot,
        capsule: {
          ...manifest.capsule,
          designRoot: restoredRoot,
          rawComponent: restoredRoot.find(
            component => component.id === manifest.capsule.componentId
          )!
        }
      }
    },

    commitHistory(
      prepared: unknown,
      callbacks: {
        moveIndex: () => void
        publishSnapshot: (snapshot: JsonRecord) => void
        publishSelection: () => void
        publishEvents: () => void
      }
    ) {
      if (!isRecord(prepared)) return fail('UNMANAGED_SESSION')
      if (prepared.reason === 'MANIFEST_UNAVAILABLE' && isRecord(prepared.fallback)) {
        callbacks.moveIndex()
        callbacks.publishSnapshot(prepared.fallback)
        callbacks.publishSelection()
        callbacks.publishEvents()
        return { ok: false as const, reason: 'UNMANAGED_FALLBACK' }
      }
      if (!usable() || !isRecord(prepared.value)) return fail('UNMANAGED_SESSION')
      const capsule = prepared.capsule as Capsule | undefined
      const historyComponent = capsule?.designRoot.find(
        component => component.id === capsule.componentId
      )
      if (!capsule || capsule.epoch !== session!.epoch || !historyComponent)
        return fail('INVALID_HISTORY')
      session!.phase = 'publishing'
      session!.tokenGeneration += 1
      try {
        callbacks.moveIndex()
        callbacks.publishSnapshot(prepared.value as JsonRecord)
        callbacks.publishSelection()
        session!.revision += 1
        session!.commitId = `history-${session!.revision}`
        const nextCapsule = { ...capsule, revision: session!.revision, commitId: session!.commitId }
        nextCapsule.rawComponent = historyComponent
        capsules.set(historyComponent, nextCapsule)
        currentCapsule = nextCapsule
        currentComponent = historyComponent
        session!.phase = 'open'
        session!.dirty = true
        session!.editGeneration += 1
        callbacks.publishEvents()
      } catch (error) {
        failQueryCapability()
        throw error
      }
      return { ok: true as const, revision: session!.revision, commitId: session!.commitId }
    },

    allowsQuery(component: unknown) {
      if (!session || session.phase === 'unmanaged') return true
      return session.phase === 'open' && component === currentComponent
    },

    markDocumentEdited,

    withFilterPasteDocumentEdit<T>(
      run: (
        ownEditToken: object,
        isOwnerCurrent: () => boolean
      ) => {
        value: T
        succeeded: boolean
        restored: boolean
        documentChanged: boolean
        residualOwnDocumentState: ResidualOwnDocumentState
        currentRoot: boolean
      }
    ) {
      const token = Object.freeze({})
      const edit: PasteEdit = {
        owner: session,
        before: session ? { ...session } : null,
        externalVersion: externalEditVersion,
        saveVersion: saveFactsVersion,
        ownDelta: 0,
        consumed: false,
        active: true
      }
      pasteEdits.set(token, edit)
      const isOwnerCurrent = () =>
        session === edit.owner &&
        (!session ||
          (session.epoch === edit.before!.epoch &&
            session.phase === edit.before!.phase &&
            session.revision === edit.before!.revision &&
            session.commitId === edit.before!.commitId &&
            session.tokenGeneration === edit.before!.tokenGeneration &&
            session.saveActive === edit.before!.saveActive))
      try {
        const result = run(token, isOwnerCurrent)
        const before = edit.before
        const sameOwner = isOwnerCurrent()
        const saveChanged = edit.saveVersion !== saveFactsVersion
        const stable =
          sameOwner &&
          !saveChanged &&
          externalEditVersion === edit.externalVersion &&
          (!session ||
            (session.targetId === before!.targetId &&
              session.scope === before!.scope &&
              session.scopeGeneration === before!.scopeGeneration &&
              session.scopeIdentity === before!.scopeIdentity &&
              session.editGeneration === before!.editGeneration + edit.ownDelta))
        const ownerRestored = !result.succeeded && result.restored && stable && result.currentRoot
        if (ownerRestored && session && before) {
          session.editGeneration = before.editGeneration
          session.dirty = before.dirty
        } else if (
          !result.succeeded &&
          sameOwner &&
          result.currentRoot &&
          ((saveChanged && result.documentChanged) ||
            (edit.ownDelta === 0 && result.residualOwnDocumentState !== 'none'))
        ) {
          // 保存观察后的补偿属于新编辑，未登记的自有残余也须保持dirty。
          markDocumentEdited()
        }
        return {
          value: result.value,
          ownerRestored,
          saveFactsChanged: saveChanged,
          ownerChanged: !sameOwner
        }
      } finally {
        edit.active = false
        pasteEdits.delete(token)
      }
    },

    captureSaveIntent(input: unknown, application = defaultActivation()) {
      if (!session?.saveActive) return fail('UNMANAGED_SESSION')
      const captured = captureSave(input)
      if (captured.ok === false) return captured
      const scope = resolveScope(captured.value.payload, application)
      if (
        captured.value.method === 'saveCanvas' &&
        [...pending.values()].some(
          token =>
            token.isCreate &&
            (token.scope === scope ||
              (token.epoch === session!.epoch &&
                token.applicationGeneration === application.generation))
        )
      )
        return fail('BUSY_CREATE')
      if (
        captured.value.method === 'saveCanvas' &&
        [...unknown.values()].some(token => token.isCreate && token.scope === scope)
      )
        return fail('BUSY_CREATE_OUTCOME_UNKNOWN')
      saveFactsVersion++
      if (session.scope !== scope || session.scopeGeneration !== application.generation) {
        session.targetId = captured.value.method === 'updateCanvas' ? captured.value.targetId : null
        session.lastAckSeq = lastAckInScope(scope)
        session.dirty = true
        session.saveOrderUncertain = overlappingScopes.has(scope) || hasUnknownInScope(scope)
      }
      session.scope = scope
      session.scopeGeneration = application.generation
      session.scopeIdentity = scopeIdentityFor(captured.value.payload, application)
      if (hasPendingInScope(scope)) {
        overlappingScopes.add(scope)
        session.saveOrderUncertain = true
        session.dirty = true
      }
      const seq = ++saveSequence
      session.saveSeq = seq
      const token: SaveToken = {
        epoch: session.epoch,
        seq,
        revision: session.revision,
        commitId: session.commitId,
        tokenGeneration: session.tokenGeneration,
        applicationGeneration: application.generation,
        applicationTuple: [...application.tuple] as CanvasSaveTuple,
        scope,
        optType: captured.value.optType,
        editGeneration: session.editGeneration,
        targetId: captured.value.targetId,
        method: captured.value.method,
        intentDigest: captured.value.intentDigest,
        payload: clone(captured.value.payload),
        appCanvasNameCheck: clone(captured.value.appCanvasNameCheck),
        dvNameCheck: clone(captured.value.dvNameCheck),
        sent: false,
        isCreate: captured.value.method === 'saveCanvas'
      }
      pending.set(seq, token)
      return { ok: true as const, token: clone(token), capture: captured.value }
    },

    validateSaveTarget(token: unknown, dvInfo: unknown, application?: CanvasSaveActivation) {
      const active = activeToken(token)
      if (
        !session?.saveActive ||
        !active ||
        !isRecord(dvInfo) ||
        active.epoch !== session.epoch ||
        !sameApplication(active, application)
      )
        return false
      const method = dvInfo.id && dvInfo.optType !== 'copy' ? 'updateCanvas' : 'saveCanvas'
      return (
        method === active.method &&
        (dvInfo.id ?? null) === active.targetId &&
        (dvInfo.optType ?? null) === active.optType
      )
    },

    markSaveSent(token: unknown, application?: CanvasSaveActivation) {
      const active = activeToken(token)
      if (
        !session?.saveActive ||
        !active ||
        active.sent ||
        active.epoch !== session.epoch ||
        !sameApplication(active, application)
      )
        return false
      saveFactsVersion++
      active.sent = true
      return true
    },

    settleSave(
      token: unknown,
      result: unknown,
      currentIntentDigest?: string,
      application?: CanvasSaveActivation
    ) {
      if (!isRecord(token) || !isRecord(result)) return fail('INVALID_TOKEN')
      if (!['unknown', 'definitely_not_written', 'success'].includes(String(result.status)))
        return fail('INVALID_RESULT')
      const active = activeToken(token)
      if (!active) {
        // A late reply may add an ACK fact to the old unknown entry, but cannot resolve it.
        const prior = unknown.get(Number(token.seq))
        if (
          prior &&
          prior.epoch === token.epoch &&
          prior.intentDigest === token.intentDigest &&
          result.status === 'success'
        ) {
          saveFactsVersion++
          archivedAcks.set(prior.seq, {
            resourceId: result.resourceId ?? prior.targetId,
            scope: prior.scope
          })
        }
        return fail('STALE_TOKEN')
      }
      saveFactsVersion++
      pending.delete(active.seq)
      const applies =
        !!session?.saveActive &&
        active.epoch === session.epoch &&
        sameApplication(active, application)
      const uncertain = (reason: string) => {
        active.unknownReason = reason
        unknown.set(active.seq, active)
        if (applies) {
          session!.saveOrderUncertain = true
          session!.dirty = true
        }
        return {
          ok: true as const,
          outcome: 'unknown' as const,
          application: 'none' as const,
          dirty: true
        }
      }
      if (result.status === 'unknown')
        return uncertain(
          typeof result.reason === 'string' ? result.reason : 'transport_outcome_unknown'
        )
      if (result.status === 'definitely_not_written') {
        if (applies) session!.dirty = true
        retireScopeOverlap(active.scope)
        return {
          ok: true as const,
          outcome: 'not_written' as const,
          application: 'none' as const,
          dirty: true
        }
      }
      if (active.isCreate && (typeof result.resourceId !== 'string' || !result.resourceId.trim()))
        return uncertain('create_succeeded_without_scalar_resource_id')
      archivedAcks.set(active.seq, {
        resourceId: result.resourceId ?? active.targetId,
        scope: active.scope
      })
      if (!applies) {
        retireScopeOverlap(active.scope)
        return {
          ok: true as const,
          outcome: 'success' as const,
          application: 'none' as const,
          dirty: true
        }
      }
      session!.lastAckSeq = Math.max(session!.lastAckSeq, active.seq)
      if (active.isCreate && session!.targetId == null) {
        session!.targetId = result.resourceId
        session!.scope = scopeFor(
          { ...active.payload, id: result.resourceId, optType: null },
          { generation: active.applicationGeneration, tuple: active.applicationTuple }
        )
        session!.scopeGeneration = active.applicationGeneration
        session!.scopeIdentity = scopeIdentityFor(
          { ...active.payload, id: result.resourceId, optType: null },
          { generation: active.applicationGeneration, tuple: active.applicationTuple }
        )
      }
      const targetMatches = active.isCreate
        ? session!.targetId === result.resourceId
        : active.targetId === session!.targetId
      const unchanged =
        active.editGeneration === session!.editGeneration &&
        currentIntentDigest === active.intentDigest &&
        targetMatches
      const currentUnknown = hasUnknownInScope(active.scope)
      const currentPending = hasPendingInScope(active.scope)
      const overlap = overlappingScopes.has(active.scope)
      const canClear = !currentUnknown && !currentPending && !overlap && unchanged
      session!.dirty = !canClear
      if (canClear) session!.saveOrderUncertain = false
      else if (overlap) session!.saveOrderUncertain = true
      retireScopeOverlap(active.scope)
      return {
        ok: true as const,
        outcome: 'success' as const,
        application: canClear
          ? ('clean' as const)
          : active.isCreate
          ? ('identity_only' as const)
          : ('none' as const),
        dirty: session!.dirty,
        lastAckSeq: session!.lastAckSeq,
        resourceId: active.isCreate ? (result.resourceId as string) : undefined
      }
    },

    getState(application?: CanvasSaveActivation, dvInfo?: JsonRecord) {
      if (!session)
        return { phase: 'unmanaged' as const, authenticated: false, blocksCreate: false }
      const currentScope = application && dvInfo ? resolveScope(dvInfo, application) : session.scope
      const currentApplication =
        !application ||
        (session.scopeGeneration === application.generation && session.scope === currentScope)
      return {
        phase: session.phase,
        saveAuthenticated: session.saveActive,
        authenticated: session.phase === 'open',
        blocksCreate: [...unknown.values(), ...pending.values()].some(
          token => token.isCreate && (!currentScope || token.scope === currentScope)
        ),
        hasUnsettledSaveInScope: [...unknown.values(), ...pending.values()].some(
          token => !currentScope || token.scope === currentScope
        ),
        epoch: session.epoch,
        revision: session.revision,
        commitId: session.commitId,
        tokenGeneration: session.tokenGeneration,
        editGeneration: session.editGeneration,
        pending: [...pending.keys()],
        outcomeUnknown: [...unknown.keys()],
        lastAckSeq: currentApplication
          ? session.lastAckSeq
          : currentScope
          ? lastAckInScope(currentScope)
          : 0,
        saveOrderUncertain: currentApplication
          ? session.saveOrderUncertain
          : !!currentScope &&
            (overlappingScopes.has(currentScope) || hasUnknownInScope(currentScope)),
        dirty: currentApplication ? session.dirty : true,
        targetId: currentApplication
          ? session.targetId
          : dvInfo?.id != null && dvInfo.optType !== 'copy'
          ? dvInfo.id
          : null,
        archivedAckSeqs: [...archivedAcks.keys()]
      }
    },

    exitQueryCapability,
    invalidate
  }
}
