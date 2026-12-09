import {
  prepareTextSingleSelectValueState,
  type VerifiedDesignValueSnapshot,
  type VerifiedDesignBinding,
  type TextSingleSelectValueState
} from '../../src/custom-component/filter-copy/query-text-single-select-value-state'

declare const verifiedSnapshot: VerifiedDesignValueSnapshot
declare const verifiedBinding: VerifiedDesignBinding
const identity = { revision: 8, resourceId: 'dashboard-1', componentId: 'q1' }
const valueState: TextSingleSelectValueState = {
  displayType: '0',
  multiple: false,
  optionValueSource: 0,
  defaultValueCheck: true,
  defaultValueFirstItem: false,
  defaultValue: 'A'
}
// 合法正例：由独立 reader 验证的接口；测试不制造生产品牌工厂。
prepareTextSingleSelectValueState({
  snapshot: verifiedSnapshot,
  expectedBinding: verifiedBinding,
  valueState
})
prepareTextSingleSelectValueState({
  // @ts-expect-error snapshot-brand: 只有 snapshot 缺失品牌，其余字段完全合法。
  snapshot: identity,
  expectedBinding: verifiedBinding,
  valueState
})
prepareTextSingleSelectValueState({
  snapshot: verifiedSnapshot,
  // @ts-expect-error binding-brand: 只有 binding 缺失品牌，其余字段完全合法。
  expectedBinding: identity,
  valueState
})
prepareTextSingleSelectValueState({
  snapshot: verifiedSnapshot,
  expectedBinding: verifiedBinding,
  // @ts-expect-error unrelated-shape: 与品牌无关的形态约束仍然生效。
  valueState: { ...valueState, multiple: true }
})
