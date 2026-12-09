import { rebuildSelectConfig } from './query-select-rebuild'

export type OrdinarySelectRebuildFailureReason =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_FIELD'
  | 'UNSUPPORTED_SHAPE'
  | 'PLAN_MISMATCH'
  | 'TARGET_UNRESOLVED'

export type OrdinarySelectRebuildResult =
  | { ok: true; value: { propValue: JsonObject[]; cascade: JsonObject[][] } }
  | { ok: false; reason: OrdinarySelectRebuildFailureReason }

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }
type JsonObject = { [key: string]: JsonValue }
export const rebuildOrdinarySelectConfig = (input: unknown): OrdinarySelectRebuildResult =>
  rebuildSelectConfig(input, 'ordinary')
