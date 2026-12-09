import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const output = path.dirname(fileURLToPath(import.meta.url))
const installed = '/Users/xiaomei/Documents/projects/dataease/core/core-frontend'
const frontend = process.env.S049_VENDOR_SOURCE_ROOT || installed
const label = process.env.S049_CONTROL_LABEL || 'residual-r004'
const require = createRequire(path.join(installed, 'package.json'))
const ts = require('typescript')
const { parse: parseSfc } = require('@vue/compiler-sfc')
const sha = value => createHash('sha256').update(value).digest('hex')
const sourcePaths = {
  view: path.join(frontend, 'src/custom-component/rich-text/DeRichTextView.vue'),
  cleanup: path.join(frontend, 'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'),
  vendor: path.join(installed, 'node_modules/tinymce/tinymce.js'),
  vue: path.join(
    installed,
    'node_modules/@tinymce/tinymce-vue/lib/es2015/main/ts/components/Editor.js'
  )
}
const sources = Object.fromEntries(
  await Promise.all(
    Object.entries(sourcePaths).map(async ([name, file]) => [name, await fs.readFile(file, 'utf8')])
  )
)
const vendorAst = ts.createSourceFile('tinymce.js', sources.vendor, ts.ScriptTarget.Latest, true)
const declarations = new Map()
function visit(node) {
  if (
    ts.isVariableDeclaration(node) &&
    ['remove$1', 'removeEditorFromList', 'EditorManager'].includes(node.name.getText(vendorAst))
  )
    declarations.set(node.name.getText(vendorAst), node)
  ts.forEachChild(node, visit)
}
visit(vendorAst)
const managerObject = declarations.get('EditorManager').initializer
const methods = Object.fromEntries(
  ['get', 'add', 'remove'].map(name => [
    name,
    managerObject.properties.find(node => node.name?.getText(vendorAst) === name).getText(vendorAst)
  ])
)
const editorRemove = declarations.get('remove$1').initializer.getText(vendorAst)
const removeFromList = declarations.get('removeEditorFromList').initializer.getText(vendorAst)
const script = parseSfc(sources.view).descriptor.scriptSetup.content
const viewAst = ts.createSourceFile(
  'DeRichTextView.ts',
  script,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS
)
const viewFunctions = new Map()
let onEditorRemove,
  sdkCallback,
  unmountUsesDispose = false
function viewVisit(node) {
  if (
    ts.isVariableDeclaration(node) &&
    ['disposeRich', 'cleanupEditor', 'cleanupEditors'].includes(node.name.getText(viewAst))
  )
    viewFunctions.set(node.name.getText(viewAst), node.initializer.getText(viewAst))
  if (
    ts.isCallExpression(node) &&
    node.expression.getText(viewAst) === 'editor.on' &&
    node.arguments[0]?.text === 'remove'
  )
    onEditorRemove = node.arguments[1].getText(viewAst)
  if (
    ts.isCallExpression(node) &&
    node.expression.getText(viewAst) === 'richCleanup.add' &&
    node.arguments[0]?.text === 'rich:sdk'
  )
    sdkCallback = node.arguments[1].getText(viewAst)
  if (
    ts.isCallExpression(node) &&
    node.expression.getText(viewAst) === 'onBeforeUnmount' &&
    node.arguments[0]?.getText(viewAst) === 'disposeRich'
  )
    unmountUsesDispose = true
  ts.forEachChild(node, viewVisit)
}
viewVisit(viewAst)
assert.ok(onEditorRemove && sdkCallback && unmountUsesDispose)
const vueAst = ts.createSourceFile('Editor.js', sources.vue, ts.ScriptTarget.Latest, true)
let vueUnmount
function vueVisit(node) {
  if (ts.isCallExpression(node) && node.expression.getText(vueAst) === 'onBeforeUnmount')
    vueUnmount = node.arguments[0].getText(vueAst)
  ts.forEachChild(node, vueVisit)
}
vueVisit(vueAst)
assert.ok(vueUnmount)
const cleanup = { exports: {} }
const warnings = []
new Function(
  'exports',
  'console',
  ts.transpileModule(sources.cleanup, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  }).outputText
)(cleanup.exports, { warn: (...args) => warnings.push(args) })
const managerFactory = new Function(
  'events',
  'window',
  'toggleGlobalEvents',
  'dispatch',
  `
 let editors=[];let beforeUnloadDelegate;
 const isString=value=>typeof value==='string',isNumber=value=>typeof value==='number',isNull=value=>value===null;
 const filter$5=(items,predicate)=>items.filter(predicate);
 const find$2=(items,predicate)=>({getOr:fallback=>items.find(predicate)??fallback});
 const each=(items,callback)=>items.forEach(callback);const DOM={select:()=>[]};
 const EditorManager={activeEditor:null,focusedEditor:null,dispatch,${methods.get},${methods.add},${methods.remove}};
 const removeEditorFromList=${removeFromList};
 return {manager:EditorManager,list:()=>editors.slice()};
`
)
const richFactorySource = `
 const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports}=api;
 let richAlive=true,richCleanupCaptured=false,richEditor=editor,editorInitialized=true;
 let paragraphTimer=undefined;
 let pendingPreparationFailure=seam('preparation-failure'),fieldChannel='controlled-field';
 const fieldSelect=()=>undefined,richEmitter={off:seam('field-off')};
 const filterPasteBinding={value:{}};
 const failEditorWaiters=seam('editor-waiters');
 const richCleanup=createFilterPasteCleanupScope(),richTimerCleanup=createFilterPasteCleanupScope();
 richTimerCleanup.add('controlled:timer',seam('timer'));
 const editorScope=createFilterPasteCleanupScope();editorScope.add('controlled:document-listener',seam('document-listener'));
 const editorCleanupScopes=[editorScope],documentCleanups=new Map([[editor,editorScope]]);
 const preparationScope=createFilterPasteCleanupScope();preparationScope.add('controlled:content-off',seam('content-off'));
 const preparationCleanups=[preparationScope];
 const cleanupEditor=${viewFunctions.get('cleanupEditor')};
 const cleanupEditors=${viewFunctions.get('cleanupEditors')};
 const disposeRich=${viewFunctions.get('disposeRich')};
 const onEditorRemoved=${onEditorRemove};
 return {disposeRich,onEditorRemoved,scope:richCleanup,state:()=>({richAlive,richCleanupCaptured,hasRichEditor:!!richEditor,editorInitialized})};
`
const richFactory = new Function(
  'editor',
  'api',
  'seam',
  ts.transpileModule(richFactorySource, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  }).outputText
)
function run(config) {
  const events = []
  const fault = Error('CONTROLLED_' + config.failure)
  let faulted = false,
    phase = 'registration',
    editorDepth = 0,
    managerDepth = 0,
    component,
    manager,
    list,
    successor,
    successorRegistered = false
  const state = () => ({
    component: component?.state() ?? null,
    registeredOld: manager?.get('controlled-editor')?.role === 'old',
    registeredSuccessor: manager?.get('controlled-editor')?.role === 'successor'
  })
  const seam =
    name =>
    (...args) => {
      events.push({ kind: 'seam', name, phase, editorDepth, managerDepth, ...state() })
      if (name === config.failure && !faulted) {
        faulted = true
        throw fault
      }
    }
  const registerSuccessor = () => {
    if (successorRegistered) return
    successorRegistered = true
    manager.add(successor)
    manager.focusedEditor = successor
    events.push({ kind: 'successor-registered', phase, ...state() })
  }
  const created = managerFactory(
    events,
    { addEventListener: seam('window-on'), removeEventListener: seam('window-off') },
    seam('global-events'),
    function (name) {
      events.push({ kind: 'manager-event', name, phase, editorDepth, managerDepth, ...state() })
      if (name === 'RemoveEditor' && config.successor === 'during-remove-event') registerSuccessor()
      if (name === 'RemoveEditor') seam('remove-editor-event')()
      return {}
    }
  )
  manager = created.manager
  list = created.list
  const originalManager = manager.remove
  manager.remove = function (...args) {
    managerDepth++
    events.push({
      kind: 'manager-entry',
      target: args[0]?.role,
      phase,
      editorDepth,
      managerDepth,
      ...state()
    })
    try {
      return originalManager.apply(this, args)
    } finally {
      managerDepth--
    }
  }
  const realRemove = new Function(
    'isNonNullable',
    'DOM$8',
    'fireRemove',
    'restoreOriginalStyles',
    'fireDetach',
    'safeDestroy',
    'return (' + editorRemove + ')'
  )(
    value => value !== null && value !== undefined,
    { remove: seam('dom-remove') },
    () => {
      seam('editor-remove-event')()
      component?.onEditorRemoved()
    },
    seam('styles'),
    seam('detach'),
    value => value?.destroy?.()
  )
  const editor = {
    id: 'controlled-editor',
    role: 'old',
    removed: false,
    destroyed: false,
    inline: true,
    getBody: () => ({ role: 'old-body' }),
    getElement: () => ({ role: 'old-element' }),
    getContainer: () => ({ role: 'old-container' }),
    save: seam('save'),
    nativeUnbound: false,
    unbindAllNativeEvents() {
      seam('unbind')()
      this.nativeUnbound = true
      events.push({ kind: 'controlled-unbind-effect', phase, editorDepth, managerDepth })
      seam('after-unbind')()
    },
    editorManager: manager,
    destroy() {
      seam('tail-destroy')()
      this.destroyed = true
    },
    remove() {
      editorDepth++
      events.push({
        kind: 'editor-entry',
        role: this.role,
        phase,
        editorDepth,
        managerDepth,
        removed: this.removed,
        ...state()
      })
      try {
        return realRemove(this)
      } finally {
        editorDepth--
      }
    }
  }
  successor = {
    id: editor.id,
    role: 'successor',
    removed: false,
    destroyed: false,
    remove() {
      events.push({ kind: 'successor-remove', phase })
      this.removed = true
    }
  }
  if (config.registered !== false) {
    manager.add(editor)
    manager.focusedEditor = editor
  }
  component = richFactory(editor, cleanup.exports, seam)
  const actualVueUnmount = new Function('getTinymce', 'vueEditor', 'return (' + vueUnmount + ')')(
    () => manager,
    editor
  )
  const reports = [],
    frameworkErrors = []
  const framework = () => {
    phase = 'tiny-vue-unmount'
    try {
      actualVueUnmount()
    } catch (error) {
      frameworkErrors.push({ sameFault: error === fault, message: error.message })
    }
  }
  const owned = name => {
    phase = name
    reports.push(component.disposeRich())
  }
  if (config.order === 'framework-first') framework()
  owned(config.order === 'owner-unmount-first' ? 'owner-before-unmount' : 'handle-dispose')
  owned(config.order === 'owner-unmount-first' ? 'handle-dispose' : 'owner-before-unmount')
  if (config.successor === 'before-framework') registerSuccessor()
  if (config.order !== 'framework-first') framework()
  owned('repeated-handle-dispose')
  const sdk = reports.at(-1).items.find(item => item.id === 'rich:sdk')
  const failures = []
  const check = (name, actual, expected) => {
    try {
      assert.deepEqual(actual, expected, name)
    } catch {
      failures.push({ name, actual, expected })
    }
  }
  const editorEvents = events.filter(event => event.kind === 'editor-entry')
  const frameworkEntries = editorEvents.filter(
    event => event.phase === 'tiny-vue-unmount' && event.editorDepth === 1
  )
  if (config.successor === undefined && config.order !== 'framework-first') {
    check('PARTIAL_TINY_EDITOR_REINVOKED', frameworkEntries.length, 0)
    check(
      'editor_entries_from_public_manager',
      editorEvents.length,
      config.registered === false || config.failure === 'remove-editor-event' ? 0 : 1
    )
  }
  if (config.order === 'framework-first' && !config.failure) {
    check('owner_sdk_absent_after_actual_remove_event', sdk, undefined)
  } else {
    check('owned_sdk_attempts', sdk?.attempts, 1)
    check('owned_vendor_entered', sdk?.callEntered, true)
    check(
      'owned_completion',
      sdk?.completion,
      config.failure && config.order !== 'framework-first' ? 'partial_unknown' : 'api_returned'
    )
  }
  check(
    'all_registered_first_party_completed',
    reports
      .at(-1)
      .items.filter(item => item.id !== 'rich:sdk')
      .every(item => item.completion === 'released'),
    true
  )
  check('terminal', reports.at(-1).terminal, true)
  check('liveness', reports.at(-1).liveness, 'invalidated')
  if (config.failure && config.order !== 'framework-first')
    check('original_vendor_error_identity', component.scope.errors().includes(fault), true)
  if (config.successor) {
    check('successor_identity_retained', manager.get(editor.id) === successor, true)
    check('successor_active_retained', manager.activeEditor === successor, true)
    check('successor_focused_retained', manager.focusedEditor === successor, true)
    check(
      'successor_remove_entries',
      events.filter(event => event.kind === 'successor-remove').length,
      0
    )
    check('successor_removed', successor.removed, false)
  }
  if (config.failure === 'after-unbind') check('controlled_unbind_effect_before_failure', editor.nativeUnbound, true)
  const removeEvent = events.findIndex(
    event => event.kind === 'manager-event' && event.name === 'RemoveEditor'
  )
  const ownedEntry = events.findIndex(
    event => event.kind === 'editor-entry' && event.phase !== 'tiny-vue-unmount'
  )
  if (removeEvent >= 0 && ownedEntry >= 0 && config.order !== 'framework-first')
    check('manager_event_before_editor_api', removeEvent < ownedEntry, true)
  if (config.failure === 'remove-editor-event' && config.order !== 'framework-first')
    check('event_failure_before_editor_api', editorEvents.length, 0)
  return {
    id: config.id,
    config,
    events,
    reports,
    frameworkErrors,
    editorEntries: editorEvents.length,
    frameworkTopLevelEditorEntries: frameworkEntries.length,
    ownedSdk: sdk ?? null,
    finalRegistry: list().map(editor => ({ id: editor.id, role: editor.role })),
    oldEditor: { removed: editor.removed, destroyed: editor.destroyed, controlledNativeUnbound: editor.nativeUnbound },
    successorRegistered,
    failures,
    status: failures.length ? 'fail' : 'pass'
  }
}
const configs = [
  { id: 'save-prefix-owner-first', failure: 'save' },
  { id: 'normal-owner-first' },
  { id: 'unbind-owner-first', failure: 'unbind' },
  { id: 'unbind-after-effect-owner-first', failure: 'after-unbind' },
  { id: 'no-registration', registered: false },
  { id: 'remove-editor-event-owner-first', failure: 'remove-editor-event' },
  { id: 'normal-owner-unmount-first', order: 'owner-unmount-first' },
  { id: 'save-prefix-owner-unmount-first', failure: 'save', order: 'owner-unmount-first' },
  { id: 'normal-framework-first', order: 'framework-first' },
  { id: 'save-prefix-framework-first', failure: 'save', order: 'framework-first' },
  { id: 'unbind-framework-first', failure: 'unbind', order: 'framework-first' },
  { id: 'same-id-successor-during-normal-event', successor: 'during-remove-event' },
  {
    id: 'same-id-successor-during-save-failure-event',
    failure: 'save',
    successor: 'during-remove-event'
  },
  { id: 'same-id-successor-after-save-failure', failure: 'save', successor: 'before-framework' }
]
const controls = configs.map(run)
await Promise.resolve()
for (const [name, file] of Object.entries(sourcePaths))
  assert.equal(await fs.readFile(file, 'utf8'), sources[name], 'source drift ' + name)
const result = {
  layer:
    '实际DeRichTextView.disposeRich、cleanupEditor/cleanupEditors及editor remove回调，真实Tiny Vue onBeforeUnmount函数、TinyMCE Editor.remove与Manager.get/add/remove/removeEditorFromList方法体，真实cleanup scope。registry/DOM/event/waiter为具名受控seam。完整SFC挂载/SDK init/浏览器未执行。',
  sources: Object.entries(sourcePaths).map(([name, file]) => ({
    name,
    path: file,
    sha256: sha(sources[name])
  })),
  extractedSha256: {
    disposeRich: sha(viewFunctions.get('disposeRich')),
    sdkCallback: sha(sdkCallback),
    editorRemove: sha(editorRemove),
    managerGet: sha(methods.get),
    managerAdd: sha(methods.add),
    managerRemove: sha(methods.remove),
    removeEditorFromList: sha(removeFromList),
    vueUnmount: sha(vueUnmount)
  },
  controls,
  warnings,
  sourceDrift: [],
  status: controls.every(control => control.status === 'pass') ? 'pass' : 'fail'
}
await fs.writeFile(
  path.join(output, 'method-controls-' + label + '.json'),
  JSON.stringify(result, null, 2) + '\n'
)
await fs.writeFile(
  path.join(output, 'sdk-callback-' + label + '.ts'),
  "import type { Editor } from 'tinymce'\ndeclare const editor: Editor\ndeclare const richCleanup: {add(id: string, release: (invocation: {enterVendor():void})=>void):void}\nrichCleanup.add('rich:sdk', " +
    sdkCallback +
    ')\n'
)
console.log(
  JSON.stringify({
    status: result.status,
    controls: controls.map(
      ({ id, status, editorEntries, frameworkTopLevelEditorEntries, ownedSdk, failures }) => ({
        id,
        status,
        editorEntries,
        frameworkTopLevelEditorEntries,
        ownedSdk,
        failures
      })
    )
  })
)
if (result.status !== 'pass') process.exitCode = 1
