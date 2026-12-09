import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const output = path.dirname(fileURLToPath(import.meta.url))
const temporary = (await fs.readFile(path.join(output, 'tmp-location.txt'), 'utf8')).trim()
const frontend = path.join(temporary, 'source/core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const ts = require('typescript')
const mittModule = require('mitt')
const mitt = mittModule.default || mittModule
const relative = 'src/custom-component/filter-copy/mvp-chart-filter-paste.ts'
const source = await fs.readFile(path.join(frontend, relative), 'utf8')
const ast = ts.createSourceFile('receiver.ts', source, ts.ScriptTarget.Latest, true)
let declaration
ts.forEachChild(ast, node => {
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'registerMvpPasteReceiver') declaration = node.getText(ast)
})
assert.ok(declaration)
const compiled = ts.transpileModule(declaration.replace(/^export /, ''), {
  compilerOptions: { target: ts.ScriptTarget.ES2022 }
}).outputText
const controls = []
for (const mode of ['normal', 'off-before-effect-once']) {
  const emitter = mitt()
  const originalOff = emitter.off
  let offEntries = 0
  emitter.off = function (...args) {
    offEntries++
    if (mode === 'off-before-effect-once' && offEntries === 1) throw Error('CONTROLLED_OFF_BEFORE_EFFECT')
    return originalOff.apply(this, args)
  }
  const register = new Function('emitter', 'receiverListeners', 'notifyFilterPasteSubscribers', `
    const receiverKey = id => 'paste-chart-filter-' + id;
    ${compiled}
    return registerMvpPasteReceiver;
  `)(emitter, new Set(), () => undefined)
  const unregister = register('controlled', () => undefined)
  const key = 'paste-chart-filter-controlled'
  assert.equal(emitter.all.get(key).length, 1)
  let firstError = null
  try { unregister() }
  catch (error) { firstError = error.message }
  const listenersAfterFirst = emitter.all.get(key)?.length || 0
  unregister()
  const listenersAfterSecond = emitter.all.get(key)?.length || 0
  assert.equal(offEntries, 1)
  assert.equal(listenersAfterSecond, mode === 'normal' ? 0 : 1)
  controls.push({ mode, firstError, offEntries, listenersAfterFirst, listenersAfterSecond, secondCallReturned: true })
  originalOff.call(emitter, key, emitter.all.get(key)?.[0])
}
const result = {
  executionLayer: '冻结r004真实registerMvpPasteReceiver函数体及已安装mitt。空subscriber通知采用显式seam，off首轮在实际方法体之前受控抛错。仅方法级控制。',
  source: { path: 'core/core-frontend/' + relative, sha256: createHash('sha256').update(source).digest('hex') },
  controls, assertions: 'pass'
}
await fs.writeFile(path.join(output, 'receiver-callback-control-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify(result.controls) + '\n')
