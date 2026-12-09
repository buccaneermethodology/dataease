import { rebuildSelectConfig } from './query-select-rebuild'

export type SingleSelectDefaultCopyFailureReason =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_FIELD'
  | 'UNSUPPORTED_SHAPE'
  | 'PLAN_MISMATCH'
  | 'TARGET_UNRESOLVED'

export type SingleSelectDefaultCopyResult =
  | { ok: true; value: { propValue: JsonObject[]; cascade: JsonObject[][] } }
  | { ok: false; reason: SingleSelectDefaultCopyFailureReason }

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }
type JsonObject = { [key: string]: JsonValue }
export const copySingleSelectDefaultConfig = (input: unknown): SingleSelectDefaultCopyResult =>
  rebuildSelectConfig(input, 'default')
