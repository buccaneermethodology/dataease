<template>
  <div
    ref="richRoot"
    class="rich-main-class"
    :class="{ 'edit-model': canEdit }"
    @keydown.stop
    @keyup.stop
    @dblclick="setEdit"
    @click="onClick"
    :style="richTextStyle"
  >
    <chart-error v-if="isError" :err-msg="errMsg" />
    <editor
      v-if="editShow && !isError"
      v-model="myValue"
      class="custom-text-content"
      :style="wrapperStyle"
      :id="tinymceId"
      :init="init"
      :disabled="!canEdit || disabled"
    />
    <div
      class="rich-placeholder"
      :class="{ 'rich-placeholder--dark': themes === 'dark' }"
      v-if="showPlaceHolder"
    >
      {{ init.outer_placeholder }}
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  createFilterPasteCleanupScope,
  mergeFilterPasteCleanupReports,
  type CleanupScope
} from '@/custom-component/filter-copy/mvp-filter-paste-cleanup'
import { formatDataEaseBi, getResourceBaseUrl } from '@/utils/url'
import tinymce from 'tinymce/tinymce' // tinymce默认hidden，不引入不显示
import 'tinymce/tinymce'
import Editor from '@tinymce/tinymce-vue'
import 'tinymce/models/dom'
import 'tinymce/themes/silver'
// Icon
import 'tinymce/icons/default'
// 語言包
import 'tinymce-i18n/langs6/zh-Hans.js'
// 引入插件
// 源代码
import 'tinymce/plugins/code'
import 'tinymce/themes/silver/theme' // 编辑器主题
import 'tinymce/icons/default' // 引入编辑器图标icon，不引入则不显示对应图标
// 引入编辑器插件（基本免费插件都在这儿了）
import 'tinymce/plugins/advlist' // 高级列表
import 'tinymce/plugins/autolink' // 自动链接
import 'tinymce/plugins/link' // 超链接
import 'tinymce/plugins/image' // 插入编辑图片
import 'tinymce/plugins/lists' // 列表插件
import 'tinymce/plugins/charmap' // 特殊字符
import 'tinymce/plugins/media' // 插入编辑媒体
import 'tinymce/plugins/wordcount' // 字数统计
import 'tinymce/plugins/table' // 表格
import 'tinymce/plugins/directionality'
import 'tinymce/plugins/nonbreaking'
import 'tinymce/plugins/pagebreak'
import './plugins' //自定义插件
import {
  computed,
  nextTick,
  reactive,
  ref,
  shallowRef,
  toRefs,
  watch,
  onMounted,
  onBeforeUnmount,
  PropType
} from 'vue'
import { cloneDeep } from 'lodash-es'
import type {
  PasteBinding,
  PasteReady,
  PreparedQuery
} from '@/custom-component/filter-copy/mvp-chart-filter-paste'
import { snapshotStoreWithOut } from '@/store/modules/data-visualization/snapshot'
import eventBus from '@/utils/eventBus'
import { guid } from '@/views/visualized/data/dataset/form/util'
import { getData } from '@/api/chart'
import { storeToRefs } from 'pinia'
import { dvMainStoreWithOut } from '@/store/modules/data-visualization/dvMain'
import ChartError from '@/views/chart/components/views/components/ChartError.vue'
import { useEmitt } from '@/hooks/web/useEmitt'
import { valueFormatter } from '@/views/chart/components/js/formatter'
import { parseJson } from '@/views/chart/components/js/util'
import { mappingColorCustom } from '@/views/chart/components/js/panel/common/common_table'
import { CHART_FONT_FAMILY_ORIGIN } from '@/views/chart/components/editor/util/chart'
import { useAppearanceStoreWithOut } from '@/store/modules/appearance'
const snapshotStore = snapshotStoreWithOut()
const errMsg = ref('')
const dvMainStore = dvMainStoreWithOut()
const { canvasViewInfo, mobileInPc } = storeToRefs(dvMainStore)
const isError = ref(false)
const appearanceStore = useAppearanceStoreWithOut()
import { useUserStoreWithOut } from '@/store/modules/user'
const userStore = useUserStoreWithOut()
import { useI18n } from '@/hooks/web/useI18n'
const { t } = useI18n()
const props = defineProps({
  pasteBinding: { type: Object as PropType<PasteBinding>, required: false },
  view: { type: Object as PropType<ChartObj>, required: false },
  scale: {
    type: Number,
    required: false,
    default: 1
  },
  element: {
    type: Object
  },
  editMode: {
    type: String,
    require: false,
    default: 'edit'
  },
  active: {
    type: Boolean,
    require: false,
    default: false
  },
  // 是否禁用
  disabled: {
    type: Boolean,
    default: false
  },
  showPosition: {
    type: String,
    required: false,
    default: 'preview'
  },
  themes: {
    type: String as PropType<EditorTheme>,
    default: 'dark'
  },
  //图表渲染id后缀
  suffixId: {
    type: String,
    required: false,
    default: 'common'
  }
})

const { editMode, active, disabled, showPosition, suffixId } = toRefs(props)
const filterPasteBinding = shallowRef<PasteBinding | undefined>(props.pasteBinding)
const element = computed(() => filterPasteBinding.value?.current.value.element ?? props.element)
const effectiveView = computed(
  () =>
    filterPasteBinding.value?.current.value.view ??
    props.view ??
    canvasViewInfo.value[element.value.id]
)
const isPasteActive = () =>
  !filterPasteBinding.value || filterPasteBinding.value.current.value.phase === 'active'
const richRoot = ref<HTMLElement | null>(null)
type RichEditor = NonNullable<ReturnType<typeof tinymce.get>>
let richEditor: RichEditor | undefined
let editorInitialized = false
let editorFailure: unknown = null
let richAlive = true
let paragraphTimer: ReturnType<typeof setTimeout> | undefined
let pendingPreparationFailure: (() => void) | undefined
let installEditorInteractions: (() => void) | undefined
let currentPaste = () => true
const editorWaiters = new Set<{ resolve(editor: RichEditor): void; reject(error: unknown): void }>()
const documentCleanups = new Map<RichEditor, CleanupScope>()
const editorCleanupScopes: CleanupScope[] = []
let editorCleanupSequence = 0
const addEditorCleanup = (editor: RichEditor, cleanup: () => void) => {
  let scope = documentCleanups.get(editor)
  if (!scope) {
    scope = createFilterPasteCleanupScope()
    documentCleanups.set(editor, scope)
    editorCleanupScopes.push(scope)
  }
  scope.add(`rich:editor-listener:${++editorCleanupSequence}`, cleanup)
}
const cleanupEditor = (editor?: RichEditor) => {
  if (!editor) return
  const scope = documentCleanups.get(editor)
  documentCleanups.delete(editor)
  scope?.dispose()
}
const cleanupEditors = () => Array.from(documentCleanups.keys()).forEach(cleanupEditor)
const richTimerCleanup = createFilterPasteCleanupScope()
let richTimerSequence = 0
const scheduleRichTimer = (callback: () => void, delay = 0) => {
  const timer = setTimeout(callback, delay)
  richTimerCleanup.add(`rich:timer:${++richTimerSequence}`, () => clearTimeout(timer))
  return timer
}
const richCleanup = createFilterPasteCleanupScope()
const preparationCleanups: CleanupScope[] = []
let richCleanupCaptured = false
const disposeRich = () => {
  richAlive = false
  if (!richCleanupCaptured) {
    richCleanupCaptured = true
    paragraphTimer = undefined
    const failure = pendingPreparationFailure
    pendingPreparationFailure = undefined
    const channel = fieldChannel
    fieldChannel = undefined
    const editor = richEditor
    richEditor = undefined
    richCleanup.add('rich:preparation-settle', () => failure?.())
    richCleanup.add('rich:waiter-settle', () => failEditorWaiters(new Error('paste_cancelled')))
    richCleanup.add('rich:field-off', () => {
      if (channel) richEmitter.off(channel, fieldSelect)
    })
    cleanupEditors()
    if (filterPasteBinding.value && editor)
      richCleanup.add('rich:sdk', invocation => {
        invocation.enterVendor()
        editor.editorManager.remove(editor)
      })
  }
  richCleanup.dispose()
  richTimerCleanup.dispose()
  editorCleanupScopes.forEach(scope => scope.dispose())
  preparationCleanups.forEach(scope => scope.dispose())
  return mergeFilterPasteCleanupReports([
    richCleanup.report(),
    richTimerCleanup.report(),
    ...editorCleanupScopes.map(scope => scope.report()),
    ...preparationCleanups.map(scope => scope.report())
  ])
}
const editorInteractive = (editor: RichEditor) =>
  richAlive && richEditor === editor && editorInitialized && !editorFailure && isPasteActive()
const { emitter: richEmitter } = useEmitt()
let fieldChannel: string | undefined
const failEditorWaiters = (error: unknown) => {
  editorWaiters.forEach(waiter => waiter.reject(error))
  editorWaiters.clear()
}
const listenEditorDocument = (
  editor: RichEditor,
  doc: Document,
  name: string,
  callback: (event: MouseEvent) => void
) => {
  const handler = (event: Event) => {
    if (editorInteractive(editor)) callback(event as MouseEvent)
  }
  doc.addEventListener(name, handler)
  addEditorCleanup(editor, () => doc.removeEventListener(name, handler))
}
const state = reactive({
  emptyValue: '-',
  data: null,
  viewDataInfo: null,
  totalItems: 0,
  firstRender: true,
  previewFirstRender: true
})
const language_map = {
  en: 'en_US',
  tw: 'zh_TW',
  'zh-CN': 'zh_CN'
}

const language = language_map[userStore.getLanguage]
const dataRowSelect = ref({})
const dataRowNameSelect = ref({})
const dataRowNameSelectSource = ref({})
const dataRowFiledName = ref([])
const initReady = ref(false)
const editShow = ref(true)
const canEdit = ref(false)
// 初始化配置
const tinymceId =
  'tinymce-view-' + element.value.id + '-' + suffixId.value + '-' + showPosition.value
const myValue = ref('')

const systemFontFamily = appearanceStore.fontList.map(item => item.name)
const curFontFamily = () => {
  let result = ''
  CHART_FONT_FAMILY_ORIGIN.concat(
    appearanceStore.fontList.map(ele => ({
      name: ele.name,
      value: ele.name
    }))
  ).forEach(font => {
    result = result + font.name + '=' + font.value + ';'
  })
  return result
}
const outerPlaceholder = t('visualization.component_input_tips')
const init = ref({
  selector: '#' + tinymceId,
  toolbar_items_size: 'small',
  language_url: formatDataEaseBi(
    `${getResourceBaseUrl()}tinymce-dataease-private/langs/${language}.js`
  ), // 汉化路径是自定义的，一般放在public或static里面
  language: language,
  skin_url: formatDataEaseBi(`${getResourceBaseUrl()}tinymce-dataease-private/skins/ui/oxide`), // 皮肤
  content_css: formatDataEaseBi(
    `${getResourceBaseUrl()}tinymce-dataease-private/skins/content/default/content.css`
  ),
  plugins:
    'vertical-content advlist autolink link image lists charmap  media wordcount table directionality pagebreak letterspacing', // 插件
  // 工具栏
  toolbar:
    'undo redo | fontfamily fontsize |forecolor backcolor bold italic letterspacing |underline strikethrough link lineheight| blocks |' +
    'top-align center-align bottom-align | alignleft aligncenter alignright | bullist numlist |' +
    ' blockquote subscript superscript removeformat | table image ',
  toolbar_location: '/',
  font_family_formats: curFontFamily(),
  font_size_formats:
    '12px 14px 16px 18px 20px 22px 24px 28px 32px 36px 42px 48px 56px 72px 80px 90px 100px 110px 120px 140px 150px 170px 190px 210px', // 字体大小
  menubar: false,
  placeholder: '',
  outer_placeholder: outerPlaceholder,
  inline: true, // 开启内联模式
  branding: false,
  relative_urls: false,
  remove_script_host: false,
  convert_urls: false,
  vertical_align: element.value.propValue.verticalAlign,
  table_default_styles: {
    width: '400px' // 或者使用 table_default_styles 设置宽度，单位为 px
  },
  setup: function (editor) {
    cleanupEditor(richEditor)
    richEditor = editor
    editorInitialized = false
    editorFailure = null
    let interactionsInstalled = false
    const onEditorFailure = error => {
      if (!richAlive || richEditor !== editor) return
      editorFailure = error || new Error('rich_editor_failed')
      failEditorWaiters(error)
      pendingPreparationFailure?.()
    }
    editor.on('Error SkinLoadError PluginLoadError LanguageLoadError', onEditorFailure)
    editor.on('remove', () => {
      cleanupEditor(editor)
      if (richEditor !== editor) return
      editorInitialized = false
      richEditor = undefined
      failEditorWaiters(new Error('rich_editor_removed'))
      pendingPreparationFailure?.()
    })
    let cloneHandle = null // 用于存储克隆的手柄
    let originalHandle = null // 用于存储原始手柄
    let originalHandleDisplay
    const releaseHandle = () => {
      if (originalHandle) originalHandle.style.display = originalHandleDisplay
      cloneHandle?.parentNode?.removeChild(cloneHandle)
      cloneHandle = null
      originalHandle = null
    }
    addEditorCleanup(editor, releaseHandle)
    editor.on('init', () => {
      if (!richAlive || richEditor !== editor) return
      editorInitialized = true
      editorFailure = null
      installEditorInteractions = () => {
        if (interactionsInstalled || !editorInteractive(editor)) return
        interactionsInstalled = true
        const doc = editor.getDoc()
        // 监测 mouseup、mousedown 和 mousemove 事件
        // 1.单元格问题 因为缩放问题 导致拖拽的坐标系有偏差，此处隐藏原有拖拽定位bar,并根据
        // 缩放比例动态调整时间定位bar的位置，这会代理鼠标移速和bar移速不同步问题，不过bar定位是准确的
        // 可以解决因为缩放导致tinymce 内部坐标系出错问题
        listenEditorDocument(editor, doc, 'mousedown', event => {
          nextTick(() => {
            if (!editorInteractive(editor)) return
            releaseHandle()
            originalHandle = (event.target as Element | null)?.closest?.(
              '.ephox-snooker-resizer-bar-dragging'
            )
            if (originalHandle) {
              // 克隆原始手柄
              cloneHandle = originalHandle.cloneNode(true)
              cloneHandle.style.zIndex = 9999 // 提升克隆手柄的层级
              originalHandleDisplay = originalHandle.style.display
              originalHandle.style.display = 'none' // 隐藏原始手柄
              // 将克隆手柄添加到原手柄的父元素中
              const parentDiv = originalHandle.parentNode // 获取原手柄的父元素
              parentDiv.appendChild(cloneHandle) // 将克隆手柄添加到父元素中
            }
          })
        })

        // 监听 mousemove 事件以更新克隆手柄位置
        listenEditorDocument(editor, doc, 'mousemove', event => {
          if (cloneHandle) {
            // // 计算鼠标移动的距离
            if (cloneHandle.offsetHeight > cloneHandle.offsetWidth) {
              // 计算鼠标移动的距离
              const offsetX = event.movementX * props.scale // 使用缩放比例进行调整
              cloneHandle.style.left = `${cloneHandle.offsetLeft + offsetX}px` // 更新克隆手柄的位置
            } else {
              // 计算鼠标移动的距离
              const offsetY = event.movementY * props.scale // 使用缩放比例进行调整
              cloneHandle.style.top = `${cloneHandle.offsetTop + offsetY}px` // 更新克隆手柄的位置
            }
          }
        })

        // 监听 mouseup 事件以结束调整
        listenEditorDocument(editor, doc, 'mouseup', () => releaseHandle())

        // 函数：根据缩放比例调整 .mce-resizehandle 的位置和大小
        const adjustResizeHandles = (aLeft, aTop) => {
          nextTick(() => {
            if (!editorInteractive(editor)) return
            const nodeRt = doc.getElementById('mceResizeHandlene')
            const nodeRb = doc.getElementById('mceResizeHandlese')
            const nodeLb = doc.getElementById('mceResizeHandlesw')
            if (nodeRt) {
              nodeRt.style.left = `${aLeft}px`
            }
            if (nodeRb) {
              nodeRb.style.left = `${aLeft}px`
              nodeRb.style.top = `${aTop}px`
            }
            if (nodeLb) {
              nodeLb.style.top = `${aTop}px`
            }
          })
        }

        // 监听 ObjectSelected 事件，点击表格时触发调整
        editor.on('ObjectSelected', event => {
          if (!editorInteractive(editor)) return
          if (event.target.nodeName === 'TABLE') {
            adjustResizeHandles(
              event.target.offsetWidth + event.target.offsetLeft,
              event.target.offsetHeight + event.target.offsetTop
            )
          }
        })

        // 监听 ObjectResized 事件，更新调整大小句柄
        // 在表格调整大小结束时
        // 解决移动表格corner点位resize时因为缩放导致的坐标系放大问题，进而导致移动错位问题
        editor.on('ObjectResized', function (e) {
          if (!editorInteractive(editor)) return
          const { target, width, height, origin } = e
          if (target.nodeName === 'TABLE' && origin.indexOf('corner') > -1) {
            // 将最终调整的宽高根据缩放比例重设
            target.style.width = `${width}px`
            target.style.height = `${height}px`
          } else if (target.nodeName === 'TABLE' && origin.indexOf('bar-col') > -1) {
            // do nothing
          }
        })
      }
      if (isPasteActive()) installEditorInteractions()
      editorWaiters.forEach(waiter => waiter.resolve(editor))
      editorWaiters.clear()
    })
  }
})

const editStatus = computed(() => {
  return editMode.value === 'edit'
})

watch(
  () => active.value,
  val => {
    if (!richAlive || !isPasteActive()) return
    if (!val) {
      const ed = tinymce.get(tinymceId)
      if (canEdit.value) {
        element.value.propValue.textValue = ed?.getContent()
      }
      element.value['editing'] = false
      canEdit.value = false
      reShow()
      myValue.value = assignment(element.value.propValue.textValue)
      ed.setContent(myValue.value)
    }
  }
)

watch(
  () => myValue.value,
  () => {
    if (!richAlive || !isPasteActive()) return
    if (canEdit.value) {
      const ed = tinymce.get(tinymceId)
      element.value.propValue.textValue = ed?.getContent()
    }
    if (initReady.value && canEdit.value) {
      snapshotStore.recordSnapshotCache('renderChart', element.value.id)
    }
    initFontFamily(myValue.value)
  }
)
const ALIGN_MAP = {
  'top-align': {},
  'center-align': {
    margin: 'auto'
  },
  'bottom-align': {
    'margin-top': 'auto'
  }
}
const wrapperStyle = computed(() => {
  const align = element.value.propValue.verticalAlign
  if (!align) {
    return {}
  }
  return ALIGN_MAP[align]
})
useEmitt({
  name: 'vertical-change-' + tinymceId,
  callback: align => {
    if (richAlive && isPasteActive()) element.value.propValue.verticalAlign = align
  }
})

const syncFieldChannel = () => {
  const next = richAlive && isPasteActive() ? 'fieldSelect-' + element.value.id : undefined
  if (fieldChannel === next) return
  if (fieldChannel) richEmitter.off(fieldChannel, fieldSelect)
  fieldChannel = next
  if (next) richEmitter.on(next, fieldSelect)
}
const viewInit = () => {
  if (!richAlive || !isPasteActive()) return
  syncFieldChannel()
  if (!filterPasteBinding.value) tinymce.init({})
  myValue.value = assignment(element.value.propValue.textValue)
}
const initCurFieldsChange = () => {
  if (richAlive && isPasteActive() && !canEdit.value) {
    myValue.value = assignment(element.value.propValue.textValue)
    const ed = tinymce.get(tinymceId)
    ed?.setContent(myValue.value)
  }
}

const jumpTargetAdaptor = () => {
  clearTimeout(paragraphTimer)
  paragraphTimer = scheduleRichTimer(() => {
    if (!richAlive || !currentPaste()) return
    const root = richEditor?.getBody() ?? richRoot.value
    const paragraphs = root?.querySelectorAll('p') ?? []
    paragraphs.forEach(p => {
      // 如果 p 标签已经有 onclick 且包含 event.stopPropagation，则跳过
      if (
        p.getAttribute('onclick') &&
        p.getAttribute('onclick').includes('event.stopPropagation()')
      ) {
        return // 已经有 stopPropagation，跳过
      }
      // 否则添加 onclick 事件
      p.setAttribute('onclick', 'event.stopPropagation()')
    })
  }, 1000)
}

const assignment = content => {
  if (content) {
    // data-mce-content 属性内的占位符只是 tinymce 元数据，展示时无需处理，先移除避免重复匹配
    content = content.replace(/\sdata-mce-content="[^"]*"/g, '')
    const on = content?.match(/\[(.+?)\]/g) || []
    if (on) {
      const thresholdStyleInfo = conditionAdaptor(state.viewDataInfo)
      on.forEach(itm => {
        if (dataRowFiledName.value.includes(decodeHTMLEntities(itm))) {
          const ele = itm.slice(1, -1)
          let value =
            dataRowNameSelect.value[ele] !== undefined ? dataRowNameSelect.value[ele] : null
          let targetValue = !!value ? value : state.emptyValue
          if (thresholdStyleInfo && thresholdStyleInfo[ele]) {
            const thresholdStyle = thresholdStyleInfo[ele]
            targetValue = `<span style="color:${thresholdStyle.color};background-color: ${thresholdStyle.backgroundColor}">${targetValue}</span>`
          }
          if (initReady.value) {
            content = content.replace(itm, targetValue)
          } else {
            content = content.replace(itm, !!value ? targetValue : '[获取中...]')
          }
        }
      })
    }
    content = content.replace('class="base-selected"', '')
    //De 本地跳转失效问题
    content = content.replace(/href="#\//g, 'href="/#/')
    content = content.replace(/href=\\"#\//g, 'href=\\"/#/')
    content = content.replace(/href=\\"#\//g, 'href=\\"/#/')
    resetSelect()
    initFontFamily(content)
    jumpTargetAdaptor()
  }

  return content
}

const decodeHTMLEntities = text => {
  if (!text) return text

  const textarea = document.createElement('textarea')
  textarea.innerHTML = text
  return textarea.value
}

const encodeHTMLEntities = text => {
  if (!text) return text

  const textarea = document.createElement('textarea')
  textarea.textContent = text
  return textarea.innerHTML
}
const initFontFamily = htmlText => {
  if (!richAlive || (filterPasteBinding.value && !canEdit.value)) return
  const regex = /font-family:\s*([^;"]+);/g
  let match
  while ((match = regex.exec(htmlText)) !== null) {
    const font = match[1].trim()
    if (systemFontFamily.includes(font)) {
      appearanceStore.setCurrentFont(font)
    }
  }
}
const fieldSelect = field => {
  if (!richAlive || !isPasteActive()) return
  const ed = tinymce.get(tinymceId)
  const fieldId = 'changeText-' + guid()
  const value =
    '<span id="' +
    fieldId +
    '"><span class="mceNonEditable" contenteditable="false">[' +
    field.name +
    ']</span></span>'
  const attachValue = '<span id="attachValue">&nbsp;</span>'
  ed.insertContent(value)
  ed.insertContent(attachValue)
  snapshotStore.resetStyleChangeTimes()
}
const onClick = () => {
  if (!richAlive || !isPasteActive()) return
  if (canEdit.value) {
    const ed = tinymce.get(tinymceId)
    if (!ed?.selection) {
      return
    }
    const node = ed.selection.getNode()
    resetSelect(node)
  }
}
const resetSelect = (node?) => {
  const edInner = tinymce.get(tinymceId)
  if (edInner?.dom) {
    const nodeArray = edInner.dom.select('.base-selected')
    if (nodeArray) {
      nodeArray.forEach(nodeInner => {
        nodeInner.removeAttribute('class')
      })
    }
    if (node) {
      const pNode = node.parentElement
      if (pNode && pNode.id && pNode.id.indexOf('changeText') > -1) {
        const innerId = '#' + pNode.id
        const domTest = edInner.dom.select(innerId)[0]
        domTest.setAttribute('class', 'base-selected')
        edInner.selection.select(domTest)
      }
    }
  }
}

const computedCanEdit = computed<boolean>(() => {
  return (
    richAlive &&
    isPasteActive() &&
    ['canvas', 'canvasDataV', 'edit'].includes(showPosition.value) &&
    editStatus.value &&
    canEdit.value === false &&
    !isError.value &&
    !disabled.value &&
    !mobileInPc.value
  )
})

const showPlaceHolder = computed<boolean>(() => {
  return (
    computedCanEdit.value && (myValue.value == undefined || myValue.value == '') && !isError.value
  )
})

const editActive = computed<boolean>(() => {
  if (element.value.canvasId.includes('Group') && !active.value) {
    return false
  } else {
    return true
  }
})

const setEdit = () => {
  if (!richAlive || !isPasteActive()) return
  const editor = richEditor
  scheduleRichTimer(() => {
    if (!editor || !editorInteractive(editor)) return
    if (computedCanEdit.value && editActive.value) {
      canEdit.value = true
      element.value['editing'] = true
      myValue.value = element.value.propValue.textValue
      const ed = tinymce.get(tinymceId)
      ed.setContent(myValue.value)
      reShow()
    }
  })
}
let reShowVersion = 0
const reShow = () => {
  const version = ++reShowVersion
  editShow.value = false
  nextTick(() => {
    if (!richAlive || !isPasteActive() || version !== reShowVersion) return
    editShow.value = true
    nextTick(() => {
      if (richAlive && isPasteActive() && version === reShowVersion) editCursor()
    })
  })
}

const editCursor = () => {
  const editor = richEditor
  scheduleRichTimer(() => {
    if (!editor || !editorInteractive(editor) || !editor.getBody()?.isConnected) return
    const myDiv = document.getElementById(tinymceId)
    // Focus the cursor on the end of the text
    const range = document.createRange()
    const sel = window.getSelection()
    if (myDiv && myDiv.childNodes.length) {
      const lastNode = myDiv.childNodes[myDiv.childNodes.length - 1]
      // 文本节点用字符长度，元素节点用子节点数量作为可用偏移的上限
      const maxOffset =
        lastNode.nodeType === Node.TEXT_NODE
          ? lastNode.textContent?.length ?? 0
          : lastNode.childNodes.length
      range.setStart(lastNode, Math.min(1, maxOffset))
      range.collapse(false)
      if (sel) {
        sel.removeAllRanges()
        sel.addRange(range)
      }
    }
    // For some browsers, it may be necessary to set the cursor to the end in another way
    if (myDiv && myDiv.focus) {
      myDiv.focus()
    }
    tinymce.init({
      selector: tinymceId,
      plugins: 'table',
      setup: function (editor) {
        editor.on('init', function () {
          console.info('====init====')
        })
      }
    })
  }, 100)
}

const updateEmptyValue = view => {
  state.emptyValue =
    view?.senior?.functionCfg?.emptyDataStrategy === 'custom'
      ? view.senior.functionCfg.emptyDataCustomValue || ''
      : '-'
}

const checkCompareCalc = view => {
  let compareCount = 0
  view.yAxis?.forEach(item => {
    if (item?.compareCalc?.type !== 'none') {
      compareCount++
    }
  })
  return compareCount > 0
}

const calcData = (view: Chart, callback) => {
  if (!richAlive || !isPasteActive()) {
    callback?.()
    return
  }
  isError.value = false
  updateEmptyValue(view)
  if (view.tableId || view['dataFrom'] === 'template') {
    const v = JSON.parse(JSON.stringify(view))
    if (!checkCompareCalc(view)) {
      v.resultCount = 1
      v.resultMode = 'custom'
    }
    getData(v)
      .then(res => {
        if (res.code && res.code !== 0) {
          isError.value = true
          errMsg.value = res.msg
        } else {
          state.data = res?.data
          state.viewDataInfo = res
          state.totalItems = res?.totalItems
          const curViewInfo = canvasViewInfo.value[element.value.id]
          // 此处是编辑时使用，多仪表板嵌入 canvasViewInfo 会被覆盖可能出现无法读取情况
          if (res.data && curViewInfo) {
            curViewInfo['curFields'] = res.data.fields
          }
          dvMainStore.setViewDataDetails(element.value.id, res)
          initReady.value = true
          initCurFields(res)
        }
        callback?.()
        nextTick(() => {
          initReady.value = true
        })
      })
      .catch(() => {
        nextTick(() => {
          initReady.value = true
        })
        callback?.()
      })
  } else if (!view.tableId) {
    state.data = []
    state.viewDataInfo = {}
    state.totalItems = 0
    const curViewInfo = canvasViewInfo.value[element.value.id]
    if (curViewInfo) {
      curViewInfo['curFields'] = []
      dvMainStore.setViewDataDetails(element.value.id, state.viewDataInfo)
      initReady.value = true
      initCurFields(curViewInfo)
    }
    initReady.value = true
    callback?.()
    nextTick(() => {
      initReady.value = true
    })
  } else {
    nextTick(() => {
      initReady.value = true
    })
    callback?.()
  }
}

const initCurFields = (chartDetails, notify = true) => {
  dataRowFiledName.value = []
  dataRowSelect.value = {}
  dataRowNameSelect.value = {}
  dataRowNameSelectSource.value = {} // 记录原格式，部分数字是经过格式化的，再匹配颜色时会有问题
  if (chartDetails.data && chartDetails.data.sourceFields) {
    const checkAllAxisStr =
      JSON.stringify(chartDetails.xAxis) +
      JSON.stringify(chartDetails.xAxisExt) +
      JSON.stringify(chartDetails.yAxis) +
      JSON.stringify(chartDetails.yAxisExt)
    chartDetails.data.sourceFields.forEach(field => {
      if (checkAllAxisStr.indexOf(field.id) > -1) {
        dataRowFiledName.value.push(`[${field.name}]`)
      }
    })
    if (checkAllAxisStr.indexOf('"记录数*"') > -1) {
      dataRowFiledName.value.push(`[记录数*]`)
    }
    // Get the corresponding relationship between id and value
    const nameIdMap = chartDetails.data.fields.reduce((pre, next) => {
      pre[next['dataeaseName']] = next['id']
      return pre
    }, {})
    const sourceFieldNameIdMap = chartDetails.data.fields.reduce((pre, next) => {
      pre[next['dataeaseName']] = next['name']
      return pre
    }, {})
    const rowData = chartDetails.data.tableRow[0]
    if (chartDetails.type === 'rich-text') {
      let yAxis = JSON.parse(JSON.stringify(chartDetails.yAxis))
      const yDataeaseNames = []
      const yDataeaseNamesCfg = []
      yAxis.forEach(yItem => {
        yDataeaseNames.push(yItem.dataeaseName)
        yDataeaseNamesCfg[yItem.dataeaseName] = yItem.formatterCfg
      })
    }
    const valueFieldMap: Record<string, Axis> = chartDetails.yAxis.reduce((p, n) => {
      p[n.dataeaseName] = n
      return p
    }, {})
    for (const key in rowData) {
      dataRowSelect.value[nameIdMap[key]] = rowData[key]
      let rowDataValue = rowData[key]
      const rowDataValueSource = rowData[key]
      const f = valueFieldMap[key]
      if (f && f.formatterCfg) {
        rowDataValue = valueFormatter(rowDataValue, f.formatterCfg)
      }
      dataRowNameSelect.value[sourceFieldNameIdMap[key]] = rowDataValue
      dataRowNameSelectSource.value[sourceFieldNameIdMap[key]] = rowDataValueSource
    }
  }
  if (notify && isPasteActive()) {
    element.value.propValue['innerType'] = chartDetails.type
    element.value.propValue['render'] = chartDetails.render
    nextTick(() => {
      if (!richAlive || !isPasteActive()) return
      initCurFieldsChange()
      eventBus.emit('initCurFields-' + element.value.id)
    })
  }
}

// 初始化此处不必刷新
const renderChart = viewInfo => {
  if (!richAlive || !isPasteActive()) return
  //do renderView
  updateEmptyValue(viewInfo)
  initCurFieldsChange()
  eventBus.emit('initCurFields-' + element.value.id)
}

const conditionAdaptor = (chart: Chart) => {
  if (!chart || !chart.senior) {
    return
  }
  const { threshold } = parseJson(chart.senior)
  if (!threshold.enable) {
    return
  }

  const idNameMapping = {}
  if (chart.xAxis && Array.isArray(chart.xAxis)) {
    chart.xAxis.forEach(item => {
      idNameMapping[item.id] = item.name
    })
  }
  if (chart.yAxis && Array.isArray(chart.yAxis)) {
    chart.yAxis.forEach(item => {
      idNameMapping[item.id] = item.name
    })
  }
  const res = {}
  const conditions = threshold.tableThreshold ?? []
  if (conditions?.length > 0) {
    for (let i = 0; i < conditions.length; i++) {
      const field = conditions[i]
      let defaultValueColor = 'none'
      let defaultBgColor = 'none'
      const colorCondition = mappingColorCustom(
        dataRowNameSelectSource.value[field.field.name],
        defaultValueColor,
        field,
        'color'
      )
      const backgroundColorCondition = mappingColorCustom(
        dataRowNameSelectSource.value[field.field.name],
        defaultBgColor,
        field,
        'backgroundColor'
      )
      res[idNameMapping[colorCondition.targetFieldId] || field.field.name] = {
        color: colorCondition.color,
        backgroundColor: backgroundColorCondition.color
      }
    }
  }
  return res
}

const richTextStyle = computed(() => [{ '--de-canvas-scale': props.scale }])

onMounted(() => {
  viewInit()
})

// 比较本次内容，忽略 TinyMCE 编辑元数据和等价的 CSS/属性序列化。
const normalizedRichContent = (html: string) => {
  const root = document.createElement('div')
  root.innerHTML = html
  root.querySelectorAll('[data-mce-bogus="all"],br[data-mce-bogus]').forEach(node => node.remove())
  root.querySelectorAll<HTMLElement>('*').forEach(node => {
    Array.from(node.attributes).forEach(attribute => {
      if (attribute.name.startsWith('data-mce-')) node.removeAttribute(attribute.name)
    })
    if (node.hasAttribute('style')) node.setAttribute('style', node.style.cssText)
  })
  // 仅根层标准block之间的ASCII排版缩进可忽略；行内空格/NBSP/pre正文原样保留。
  const blocks = new Set([
    'P',
    'DIV',
    'TABLE',
    'UL',
    'OL',
    'BLOCKQUOTE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6'
  ])
  const children = Array.from(root.childNodes || [])
  const block = (node?: Node) =>
    node?.nodeType === 1 && blocks.has(node.nodeName) && !(node as HTMLElement).style?.display
  children.forEach((child, index) => {
    if (
      child.nodeType === 3 &&
      /^[ \t\r\n]+$/.test(child.textContent ?? '') &&
      block(children[index - 1]) &&
      block(children[index + 1])
    )
      child.parentNode?.removeChild(child)
  })
  return root
}
const sameRichContent = (actual: string, expected: string) =>
  normalizedRichContent(expected).isEqualNode(normalizedRichContent(actual))
const prepareFilterPaste = async (
  input: PreparedQuery,
  binding: PasteBinding,
  isCurrent: () => boolean
): Promise<PasteReady> => {
  if (input.kind !== 'queried' || !richAlive || input.response.type !== 'rich-text')
    return { ok: false, reason: 'preparation_unavailable' }
  filterPasteBinding.value = binding
  currentPaste = () => richAlive && isCurrent()
  let timer: ReturnType<typeof setTimeout>
  let stopContent: (() => void) | undefined
  let rejectContent: ((error: Error) => void) | undefined
  const preparationCleanup = createFilterPasteCleanupScope()
  preparationCleanups.push(preparationCleanup)
  preparationCleanup.add('rich:content-off', () => stopContent?.())
  preparationCleanup.add('rich:content-timer', () => clearTimeout(timer))
  const dispose = disposeRich
  try {
    if (!currentPaste() || editorFailure) throw new Error('rich_editor_failed')
    const response = cloneDeep(input.response)
    const data = response.data as unknown as {
      fields: ChartViewField[]
      sourceFields: ChartViewField[]
      tableRow: Record<string, unknown>[]
    }
    if (
      !data ||
      !Array.isArray(data.fields) ||
      !Array.isArray(data.sourceFields) ||
      !Array.isArray(data.tableRow)
    )
      throw new Error('rich_data_invalid')
    state.data = response.data
    state.viewDataInfo = response
    state.totalItems = response.totalItems ?? 0
    initReady.value = true
    updateEmptyValue(response)
    initCurFields(response, false)
    let preparedContent = ''
    const assertEditor = (editor: RichEditor) => {
      const body = editor.getBody()
      if (
        !richAlive ||
        !currentPaste() ||
        editorFailure ||
        richEditor !== editor ||
        !editorInitialized ||
        !editor.initialized
      )
        throw new Error('rich_editor_failed')
      if (!body?.isConnected) throw new Error('rich_editor_disconnected')
      const size = body.getBoundingClientRect()
      if (size.width <= 1 || size.height <= 1) throw new Error('rich_editor_disconnected')
      return body
    }
    const assertContent = (editor: RichEditor) => {
      const body = assertEditor(editor)
      if (
        !sameRichContent(editor.getContent(), preparedContent) ||
        !sameRichContent(body.innerHTML, preparedContent)
      )
        throw new Error('rich_editor_content_changed')
    }
    const preparation = async () => {
      const editor = await new Promise<RichEditor>((resolve, reject) => {
        if (richEditor && editorInitialized) resolve(richEditor)
        else editorWaiters.add({ resolve, reject })
      })
      assertEditor(editor)
      const content = assignment(element.value.propValue.textValue) || ''
      preparedContent = content
      await new Promise<void>((resolve, reject) => {
        rejectContent = reject
        const check = () => {
          void nextTick().then(() => {
            try {
              const body = assertEditor(editor)
              if (
                sameRichContent(editor.getContent(), content) &&
                sameRichContent(body.innerHTML, content)
              )
                resolve()
            } catch (error) {
              reject(error)
            }
          })
        }
        stopContent = () => editor.off('SetContent LoadContent', check)
        editor.on('SetContent LoadContent', check)
        myValue.value = content
        editor.setContent(content)
      })
      assertContent(editor)
      return editor
    }
    const editor = await Promise.race([
      preparation(),
      new Promise<never>((_, reject) => {
        pendingPreparationFailure = () => {
          const error = new Error('rich_editor_failed')
          rejectContent?.(error)
          reject(error)
        }
        timer = setTimeout(() => reject(new Error('rich_editor_timeout')), 10000)
      })
    ])
    assertContent(editor)
    const metadata = {
      kind: 'rich-text' as const,
      drillFilters: cloneDeep(response.drillFilters || []),
      fields: cloneDeep(data.fields),
      innerType: response.type,
      render: response.render
    }
    return {
      ok: true,
      handle: {
        key: props.suffixId,
        binding,
        instance: editor,
        get metadata() {
          assertContent(editor)
          return metadata
        },
        dispose
      }
    }
  } catch {
    dispose()
    return { ok: false, reason: 'paste_render_failed' }
  } finally {
    preparationCleanup.dispose()
    pendingPreparationFailure = undefined
  }
}
watch(
  () => [isPasteActive(), element.value.id],
  () => {
    syncFieldChannel()
    if (richAlive && isPasteActive() && editorInitialized) {
      try {
        installEditorInteractions?.()
      } catch (error) {
        console.warn('Rich text editing interactions unavailable', error)
      }
    }
  },
  { flush: 'sync' }
)
onBeforeUnmount(disposeRich)

defineExpose({
  canPrepareFilterPaste: () => richAlive && effectiveView.value?.type === 'rich-text',
  prepareFilterPaste,
  calcData,
  renderChart
})
</script>

<style lang="less" scoped>
.rich-main-class {
  display: flex;
  font-size: initial;
  width: 100%;
  height: 100%;
  overflow-y: auto !important;
  position: relative;
  div::-webkit-scrollbar {
    width: 0px !important;
    height: 0px !important;
  }
}

:deep(.ol) {
  display: block !important;
  list-style-type: decimal;
  margin-block-start: 1em !important;
  margin-block-end: 1em !important;
  margin-inline-start: 0px !important;
  margin-inline-end: 0px !important;
  padding-inline-start: 40px !important;
}

:deep(ul) {
  display: block !important;
  list-style-type: disc;
  margin-block-start: 1em !important;
  margin-block-end: 1em !important;
  margin-inline-start: 0px !important;
  margin-inline-end: 0px !important;
  padding-inline-start: 40px !important;
}

:deep(li) {
  margin-left: 20px;
  display: list-item !important;
  text-align: -webkit-match-parent !important;
}

:deep(.base-selected) {
  background-color: #b4d7ff;
}

:deep(p) {
  margin: 0px;
  padding: 0px;
}

.edit-model {
  cursor: text;
}

.mceNonEditable {
  background: rgba(51, 112, 255, 0.4);
}

.tox-tinymce-inline {
  left: var(--drawLeft);
  right: var(--drawRight);
}
</style>

<style lang="less">
.tox-tinymce-inline {
  border-radius: 2px !important;
  border-bottom: 1px solid #ccc !important;
  z-index: 1000;
}
.tox-tbtn {
  height: auto !important;
}
.tox-collection__item-label {
  p {
    color: #1a1a1a !important;
  }
  h1 {
    color: #1a1a1a !important;
  }
  h2 {
    color: #1a1a1a !important;
  }
  h3 {
    color: #1a1a1a !important;
  }
  h4 {
    color: #1a1a1a !important;
  }
  h5 {
    color: #1a1a1a !important;
  }
  h6 {
    color: #1a1a1a !important;
  }
  pre {
    color: #1a1a1a !important;
  }
}

.rich-placeholder {
  position: absolute;
  top: 50%;
  left: 50%;

  color: #646a73;
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  line-height: 24px;

  transform: translate(-50%, -50%);

  &.rich-placeholder--dark {
    color: #fff;
  }
}

.custom-text-content {
  width: 100%;
  overflow-y: auto;
  outline: none !important;
  border: none !important;
  ol {
    list-style-type: decimal;
  }
}
</style>
