import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const output = path.dirname(fileURLToPath(import.meta.url))
const temporary = (await fs.readFile(path.join(output, 'tmp-location.txt'), 'utf8')).trim()
const frontend = path.join(temporary, 'source/core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const ts = require('typescript')
const vendorPath = path.join(frontend, 'node_modules/tinymce/tinymce.js')
const cleanupPath = path.join(frontend, 'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts')
const vendorSource = await fs.readFile(vendorPath, 'utf8')
const cleanupSource = await fs.readFile(cleanupPath, 'utf8')
const ast = ts.createSourceFile(vendorPath, vendorSource, ts.ScriptTarget.Latest, true)
const declarations = new Map()
const visit = node => {
  if (ts.isVariableDeclaration(node) && ['remove$1', 'removeEditorFromList', 'EditorManager'].includes(node.name.getText(ast))) {
    declarations.set(node.name.getText(ast), node)
  }
  ts.forEachChild(node, visit)
}
visit(ast)
const managerObject = declarations.get('EditorManager').initializer
const managerMethods = Object.fromEntries(['get', 'remove'].map(name => [name, managerObject.properties.find(node => node.name?.getText(ast) === name).getText(ast)]))
const editorRemoveText = declarations.get('remove$1').initializer.getText(ast)
const removeFromListText = declarations.get('removeEditorFromList').initializer.getText(ast)
const cleanupModule = { exports: {} }
const warnings = []
new Function('exports', 'console', ts.transpileModule(cleanupSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
}).outputText)(cleanupModule.exports, { warn: (...args) => warnings.push(args) })

function control(id, failure, entry, registered = true) {
  const events = []
  let phase = 'owner-dispose'
  let editorDepth = 0
  let managerDepth = 0
  let seamFaulted = false
  const seam = name => () => {
    events.push({ kind: 'seam', name, phase, editorDepth, managerDepth })
    if (name === failure && !seamFaulted) {
      seamFaulted = true
      throw new Error('CONTROLLED_' + name)
    }
  }
  const registry = { editors: [] }
  const managerFactory = new Function('registry', 'events', 'window', 'toggleGlobalEvents', `
    let editors = registry.editors;
    let beforeUnloadDelegate;
    const isString = value => typeof value === 'string';
    const isNumber = value => typeof value === 'number';
    const isNull = value => value === null;
    const filter$5 = (items, predicate) => items.filter(predicate);
    const find$2 = (items, predicate) => ({ getOr: fallback => items.find(predicate) ?? fallback });
    const each = (items, callback) => items.forEach(callback);
    const DOM = { select: () => [] };
    const EditorManager = {
      activeEditor: null,
      focusedEditor: null,
      dispatch(name) { events.push({ kind: 'manager-event', name }); },
      ${managerMethods.get},
      ${managerMethods.remove}
    };
    const removeEditorFromList = ${removeFromListText};
    return { manager: EditorManager, remaining: () => editors.length };
  `)
  const { manager, remaining } = managerFactory(registry, events, {
    removeEventListener: seam('window-off')
  }, seam('toggle-global-events'))
  const originalDispatch = manager.dispatch
  manager.dispatch = function (...args) {
    seam('manager-dispatch')()
    return originalDispatch.apply(this, args)
  }
  const originalManagerRemove = manager.remove
  manager.remove = function (...args) {
    managerDepth++
    events.push({ kind: 'manager-entry', phase, editorDepth, managerDepth })
    try { return originalManagerRemove.apply(this, args) }
    finally { managerDepth-- }
  }
  const realEditorRemove = new Function('isNonNullable', 'DOM$8', 'fireRemove', 'restoreOriginalStyles', 'fireDetach', 'safeDestroy', 'return (' + editorRemoveText + ')')(
    value => value !== null && value !== undefined,
    { remove: seam('dom-remove') }, seam('fire-remove'), seam('styles'), seam('detach'), value => value?.destroy?.()
  )
  const editor = {
    id: 'controlled-editor', removed: false, destroyed: false,
    getBody: () => ({}), getElement: () => null, getContainer: () => ({}),
    save: seam('save'), unbindAllNativeEvents: seam('unbind'),
    editorManager: manager,
    destroy() { seam('tail-destroy')(); this.destroyed = true },
    remove() {
      editorDepth++
      events.push({ kind: 'editor-entry', phase, editorDepth, managerDepth, removed: this.removed })
      try { return realEditorRemove(this) }
      finally { editorDepth-- }
    }
  }
  if (registered) registry.editors.push(editor)
  const scope = cleanupModule.exports.createFilterPasteCleanupScope()
  scope.add('rich:sdk', invocation => {
    invocation.enterVendor()
    if (entry === 'manager') manager.remove(editor)
    else editor.remove()
  })
  scope.add('rich:later-local', seam('later-local'))
  const reports = [scope.dispose(), scope.dispose()]
  phase = 'tiny-vue-unmount-manager'
  let frameworkError = null
  try { manager.remove(editor) }
  catch (error) { frameworkError = error.message }
  phase = 'owner-repeated-dispose'
  reports.push(scope.dispose())
  return {
    id, failure, ownerEntry: entry, initiallyRegistered: registered, events, reports, frameworkError,
    editorEntries: events.filter(event => event.kind === 'editor-entry').length,
    ownerTopLevelEditorEntries: events.filter(event => event.kind === 'editor-entry' && event.phase.startsWith('owner-') && event.editorDepth === 1).length,
    frameworkTopLevelEditorEntries: events.filter(event => event.kind === 'editor-entry' && event.phase === 'tiny-vue-unmount-manager' && event.editorDepth === 1).length,
    finalRegistryCount: remaining(), removed: editor.removed, destroyed: editor.destroyed
  }
}

const controls = [
  control('normal-direct-owner', null, 'direct'),
  control('save-throw-direct-owner', 'save', 'direct'),
  control('unbind-throw-direct-owner', 'unbind', 'direct'),
  control('save-throw-manager-owner', 'save', 'manager'),
  control('not-registered-manager-owner', null, 'manager', false),
  control('manager-dispatch-throw-manager-owner', 'manager-dispatch', 'manager')
]
assert.deepEqual(controls.map(control => control.editorEntries), [2, 2, 2, 1, 0, 0])
assert.deepEqual(controls.map(control => control.frameworkTopLevelEditorEntries), [0, 1, 1, 0, 0, 0])
for (const control of controls) {
  assert.equal(control.ownerTopLevelEditorEntries, control.initiallyRegistered && control.failure !== 'manager-dispatch' ? 1 : 0)
  const sdk = control.reports.at(-1).items.find(item => item.id === 'rich:sdk')
  assert.equal(sdk.attempts, 1)
  assert.equal(sdk.completion, control.failure ? 'partial_unknown' : 'api_returned')
  assert.equal(control.reports.at(-1).items.find(item => item.id === 'rich:later-local').completion, 'released')
}
const sha = source => createHash('sha256').update(source).digest('hex')
const result = {
  executionLayer: '真实Editor.remove、Manager.get/remove、removeEditorFromList方法体，加受控registry/DOM/event辅助seam和真实cleanup scope。未加载完整Tiny Vue、浏览器或真实DOM。',
  sources: [
    { path: 'core/core-frontend/node_modules/tinymce/tinymce.js', sha256: sha(vendorSource) },
    { path: 'core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts', sha256: sha(cleanupSource) }
  ],
  extractedMethodSha256: { editorRemove: sha(editorRemoveText), managerRemove: sha(managerMethods.remove), managerGet: sha(managerMethods.get), removeEditorFromList: sha(removeFromListText) },
  controls, warnings, assertions: 'pass'
}
await fs.writeFile(path.join(output, 'method-controls-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify({ assertions: result.assertions, controls: controls.map(({ id, editorEntries, ownerTopLevelEditorEntries, frameworkTopLevelEditorEntries, finalRegistryCount, removed, destroyed }) => ({ id, editorEntries, ownerTopLevelEditorEntries, frameworkTopLevelEditorEntries, finalRegistryCount, removed, destroyed })) }) + '\n')
