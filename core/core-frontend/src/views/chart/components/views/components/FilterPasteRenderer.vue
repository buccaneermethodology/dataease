<script setup lang="ts">
import { computed, onBeforeUnmount, onErrorCaptured, ref, type PropType } from 'vue'
import ChartComponentG2Plot from './ChartComponentG2Plot.vue'
import ChartComponentS2 from './ChartComponentS2.vue'
import DeIndicator from '@/custom-component/indicator/DeIndicator.vue'
import DeRichTextView from '@/custom-component/rich-text/DeRichTextView.vue'
import DePictureGroup from '@/custom-component/picture-group/Component.vue'
import chartViewManager from '@/views/chart/components/js/panel'
import { filterPasteRendererFamily } from '@/custom-component/filter-copy/mvp-filter-paste-capability'
import {
  createFilterPasteCleanupScope,
  mergeFilterPasteCleanupReports,
  retireFilterPasteHandle,
  runFilterPasteRetirement,
  type CleanupScope
} from '@/custom-component/filter-copy/mvp-filter-paste-cleanup'
import type {
  PasteBinding,
  PreparedQuery,
  PasteReady,
  FilterPasteRendererPublic,
  PreparedFilterPaste
} from '@/custom-component/filter-copy/mvp-chart-filter-paste'

const props = defineProps({
  binding: { type: Object as PropType<PasteBinding>, required: true },
  suffixId: { type: String, required: true },
  scale: { type: Number, default: 1 },
  showPosition: { type: String, default: 'canvas' },
  fontFamily: { type: String, default: 'inherit' },
  themes: { type: String, default: 'light' },
  commonParams: { type: Object, default: undefined },
  active: { type: Boolean, default: false },
  drillLength: { type: Number, default: 0 },
  editMode: { type: String, default: 'edit' },
  disabled: { type: Boolean, default: false },
  dynamicAreaId: { type: String, default: '' }
})
const emit = defineEmits([
  'onChartClick',
  'onPointClick',
  'onDrillFilters',
  'onJumpClick',
  'onComponentEvent',
  'resetLoading'
])
const component = ref<FilterPasteRendererPublic>()
const inputs = computed(() => props.binding.current.value)
const renderer = computed(() => {
  const library = chartViewManager.getChartView(
    inputs.value.view.render,
    inputs.value.view.type
  )?.library
  const family = filterPasteRendererFamily(library)
  const components = {
    g2: ChartComponentG2Plot,
    s2: ChartComponentS2,
    indicator: DeIndicator,
    'rich-text': DeRichTextView,
    'picture-group': DePictureGroup
  }
  return family ? components[family] : null
})
let alive = true
let renderError = false
let rejectRender: (() => void) | null = null
type RenderPreparation = { settlement: CleanupScope; timer: CleanupScope }
const renderPreparations = new Set<RenderPreparation>()
const retireRenderPreparation = (cleanup: RenderPreparation, settled = false) => {
  renderPreparations.delete(cleanup)
  const settlement = cleanup.settlement.dispose()
  // 结算 callback 持续失败时，原 deadline 仍负责有界结束等待。
  return mergeFilterPasteCleanupReports([
    settlement,
    settled ? cleanup.timer.dispose() : cleanup.timer.report()
  ])
}
const retireRenderPreparations = () => {
  rejectRender = null
  Array.from(renderPreparations).forEach(cleanup => retireRenderPreparation(cleanup))
}
onErrorCaptured(() => {
  if (inputs.value.phase === 'active') return
  renderError = true
  retireRenderPreparations()
  return false
})
const forward = (name, ...args) => {
  if (alive && inputs.value.phase === 'active') emit(name, ...args)
}
const retireHandle = (handle: PreparedFilterPaste) =>
  runFilterPasteRetirement(handle, () => retireFilterPasteHandle(handle))
const prepareFilterPaste: FilterPasteRendererPublic['prepareFilterPaste'] = async (
  input: PreparedQuery,
  binding: PasteBinding,
  isCurrent
): Promise<PasteReady> => {
  if (renderError) return { ok: false, reason: 'paste_render_failed' }
  if (!alive || !renderer.value || !component.value?.prepareFilterPaste)
    return { ok: false, reason: 'preparation_unavailable' }
  const cleanup: RenderPreparation = {
    settlement: createFilterPasteCleanupScope(),
    timer: createFilterPasteCleanupScope()
  }
  let rejectPreparation: (() => void) | null = null
  let abandoned = false
  const failure = new Promise<PasteReady>(resolve => {
    const reject = () => resolve({ ok: false, reason: 'paste_render_failed' })
    rejectRender = reject
    rejectPreparation = reject
    cleanup.settlement.add('renderer:render-error-reject', () => reject())
    const library = chartViewManager.getChartView(
      inputs.value.view.render,
      inputs.value.view.type
    )?.library
    const timer = setTimeout(
      () => resolve({ ok: false, reason: 'paste_timeout' }),
      ['l7', 'l7plot'].includes(library) ? 32000 : 12000
    )
    cleanup.timer.add('renderer:race-timer', () => clearTimeout(timer))
  })
  renderPreparations.add(cleanup)
  try {
    const preparation = component.value
      .prepareFilterPaste(input, binding, () => alive && !renderError && isCurrent())
      .then(result => {
        if (result.ok === true && (abandoned || renderError || !alive || !isCurrent())) {
          retireHandle(result.handle)
          return { ok: false as const, reason: 'paste_render_failed' }
        }
        return result
      })
    const result = await Promise.race([preparation, failure])
    if (result.ok !== true) abandoned = true
    if (renderError || !alive || !isCurrent()) {
      if (result.ok === true) retireHandle(result.handle)
      return { ok: false, reason: 'paste_render_failed' }
    }
    return result
  } catch {
    return { ok: false, reason: 'paste_render_failed' }
  } finally {
    if (rejectRender === rejectPreparation) rejectRender = null
    rejectPreparation = null
    retireRenderPreparation(cleanup, true)
  }
}
onBeforeUnmount(() => {
  alive = false
  retireRenderPreparations()
})
defineExpose({ component, prepareFilterPaste })
</script>

<template>
  <component
    :is="renderer"
    v-if="renderer"
    ref="component"
    :paste-binding="binding"
    :view="inputs.view"
    :element="inputs.element"
    :suffix-id="suffixId"
    :scale="scale"
    :show-position="showPosition"
    :font-family="fontFamily"
    :themes="themes"
    :common-params="commonParams"
    :active="active"
    :drill-length="drillLength"
    :edit-mode="editMode"
    :disabled="!['canvas', 'canvasDataV'].includes(showPosition) || disabled"
    :dynamic-area-id="dynamicAreaId"
    @onChartClick="(...args) => forward('onChartClick', ...args)"
    @onPointClick="(...args) => forward('onPointClick', ...args)"
    @onDrillFilters="(...args) => forward('onDrillFilters', ...args)"
    @onJumpClick="(...args) => forward('onJumpClick', ...args)"
    @onComponentEvent="(...args) => forward('onComponentEvent', ...args)"
    @resetLoading="(...args) => forward('resetLoading', ...args)"
  />
</template>
