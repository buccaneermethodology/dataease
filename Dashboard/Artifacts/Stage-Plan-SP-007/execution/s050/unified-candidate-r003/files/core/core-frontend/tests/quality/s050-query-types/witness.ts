import {
  rebuildOrdinarySelectConfig,
  type OrdinarySelectRebuildFailureReason,
  type OrdinarySelectRebuildResult
} from '../../../src/custom-component/filter-copy/query-ordinary-select-rebuild'
import {
  rebuildSingleSelectConfig,
  type SingleSelectRebuildFailureReason,
  type SingleSelectRebuildResult
} from '../../../src/custom-component/filter-copy/query-single-select-rebuild'
import {
  copySingleSelectDefaultConfig,
  type SingleSelectDefaultCopyFailureReason,
  type SingleSelectDefaultCopyResult
} from '../../../src/custom-component/filter-copy/query-single-select-default-copy'
import { cloneJson, sameJson } from '../../../src/custom-component/filter-copy/query-json-data'
import { rebuildSelectConfig } from '../../../src/custom-component/filter-copy/query-select-rebuild'

type Reasons =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_FIELD'
  | 'UNSUPPORTED_SHAPE'
  | 'PLAN_MISMATCH'
  | 'TARGET_UNRESOLVED'
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false
const ordinaryReasons: Equal<Reasons, OrdinarySelectRebuildFailureReason> = true
const singleReasons: Equal<Reasons, SingleSelectRebuildFailureReason> = true
const defaultReasons: Equal<Reasons, SingleSelectDefaultCopyFailureReason> = true
const ordinary: (input: unknown) => OrdinarySelectRebuildResult = rebuildOrdinarySelectConfig
const single: (input: unknown) => SingleSelectRebuildResult = rebuildSingleSelectConfig
const defaults: (input: unknown) => SingleSelectDefaultCopyResult = copySingleSelectDefaultConfig
const value = cloneJson({ x: ['A'] })
const same: boolean = sameJson(value, { x: ['A'] })
for (const result of [ordinary({}), single({}), defaults({})]) {
  if (result.ok === false) {
    const reason: Reasons = result.reason
    void reason
  } else {
    const id = result.value.propValue[0]?.id
    void id
  }
}
rebuildSelectConfig({}, 'ordinary')
void [ordinaryReasons, singleReasons, defaultReasons, same]
