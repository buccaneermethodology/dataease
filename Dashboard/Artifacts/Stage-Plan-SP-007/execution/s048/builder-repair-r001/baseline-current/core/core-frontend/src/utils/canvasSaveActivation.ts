import { watch, type WatchStopHandle } from 'vue'

export type CanvasSaveTuple = readonly [unknown, unknown, unknown, unknown, unknown]
export interface CanvasSaveActivation {
  generation: number
  tuple: CanvasSaveTuple
}
interface CanvasIdentityStore {
  dvInfo: { id?: unknown; type?: unknown; optType?: unknown }
}
interface CanvasUserStore {
  uid: unknown
  oid: unknown
}
let generation = 0
let tuple: CanvasSaveTuple = [null, null, null, null, null]
let installedDv: CanvasIdentityStore | null = null
let installedUser: CanvasUserStore | null = null
let stop: WatchStopHandle | undefined
let adoption: { steps: CanvasSaveTuple[]; valid: boolean } | null = null
const same = (left: CanvasSaveTuple, right: CanvasSaveTuple) =>
  left.every((value, index) => value === right[index])

/** One synchronous observer for the singleton editor; intermediate ABA changes are observable. */
export function ensureCanvasSaveActivation(dv: CanvasIdentityStore, user: CanvasUserStore) {
  if (installedDv === dv && installedUser === user) return
  stop?.()
  installedDv = dv
  installedUser = user
  const read = (): CanvasSaveTuple => [
    dv.dvInfo.id ?? null,
    dv.dvInfo.type ?? null,
    dv.dvInfo.optType ?? null,
    user.uid ?? null,
    user.oid ?? null
  ]
  tuple = read()
  invalidateCanvasSaveActivation('observer_installed')
  stop = watch(
    read,
    next => {
      if (same(tuple, next)) return
      if (adoption?.valid && adoption.steps.length && same(adoption.steps[0], next)) {
        adoption.steps.shift()
      } else {
        if (adoption) adoption.valid = false
        invalidateCanvasSaveActivation('semantic_identity_changed')
      }
      tuple = next
    },
    { flush: 'sync' }
  )
}

export function readCanvasSaveActivation(): CanvasSaveActivation {
  return { generation, tuple: [...tuple] as CanvasSaveTuple }
}

export function invalidateCanvasSaveActivation(_reason: string) {
  generation += 1
}

/** The only exception is the exact, already acknowledged create identity transition. */
export function adoptCreatedResourceIdentity(
  token: { applicationGeneration: number; applicationTuple: CanvasSaveTuple },
  id: string,
  writeIdentity: () => void
) {
  if (!id || token.applicationGeneration !== generation || !same(tuple, token.applicationTuple))
    return false
  const before = tuple
  const withId: CanvasSaveTuple = [id, before[1], before[2], before[3], before[4]]
  const final: CanvasSaveTuple = [id, before[1], null, before[3], before[4]]
  const steps: CanvasSaveTuple[] = []
  if (!same(before, withId)) steps.push(withId)
  if (!same(withId, final)) steps.push(final)
  const ticket = { steps, valid: true }
  adoption = ticket
  try {
    writeIdentity()
    return (
      ticket.valid &&
      ticket.steps.length === 0 &&
      same(tuple, final) &&
      token.applicationGeneration === generation
    )
  } finally {
    adoption = null
  }
}
