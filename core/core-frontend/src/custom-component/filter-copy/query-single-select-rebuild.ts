import { rebuildSelectConfig } from './query-select-rebuild'

export type SingleSelectRebuildFailureReason =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_FIELD'
  | 'UNSUPPORTED_SHAPE'
  | 'PLAN_MISMATCH'
  | 'TARGET_UNRESOLVED'

export type SingleSelectRebuildResult =
  | { ok: true; value: { propValue: JsonObject[]; cascade: JsonObject[][] } }
  | { ok: false; reason: SingleSelectRebuildFailureReason }

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }
type JsonObject = { [key: string]: JsonValue }
export const rebuildSingleSelectConfig = (input: unknown): SingleSelectRebuildResult =>
  rebuildSelectConfig(input, 'single')
