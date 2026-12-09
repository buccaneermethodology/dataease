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
const { parse } = require('@vue/compiler-sfc')
const source = await fs.readFile(path.join(frontend, 'src/custom-component/picture-group/Component.vue'), 'utf8')
const setup = parse(source).descriptor.scriptSetup.content
const ast = ts.createSourceFile('picture.ts', setup, ts.ScriptTarget.Latest, true)
let initializer
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'disposePicture') initializer = node.initializer.getText(ast)
  ts.forEachChild(node, visit)
}
visit(ast)
assert.ok(initializer)
const cleanupSource = await fs.readFile(path.join(frontend, 'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'), 'utf8')
const module = { exports: {} }
new Function('exports', 'console', ts.transpileModule(cleanupSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(module.exports, { warn() {} })
const controls = []
for (const kind of ['object-handle', 'number-handle']) {
  const carousel = kind === 'object-handle' ? { label: 'carousel' } : 101
  const refresh = kind === 'object-handle' ? { label: 'refresh' } : 102
  const attempts = []
  let faulted = false
  const clearInterval = handle => {
    attempts.push({ handle: handle === carousel ? 'carousel' : 'refresh', returned: handle !== carousel || faulted })
    if (handle === carousel && !faulted) {
      faulted = true
      throw Error('CONTROLLED_CLEAR_BEFORE_EFFECT')
    }
  }
  const factory = new Function('createFilterPasteCleanupScope', 'mergeFilterPasteCleanupReports', 'clearInterval', 'carousel', 'refresh', `
    let pictureAlive = true;
    let cancelImageWait = null;
    let carouselTimer = carousel;
    let innerRefreshTimer = refresh;
    const imageWaitCleanups = [];
    const pictureCleanup = createFilterPasteCleanupScope();
    let pictureCleanupCaptured = false;
    const disposePicture = ${initializer};
    return { disposePicture, snapshot: () => ({ pictureAlive, carouselTimer, innerRefreshTimer, cancelImageWait }) };
  `)
  const subject = factory(module.exports.createFilterPasteCleanupScope, module.exports.mergeFilterPasteCleanupReports, clearInterval, carousel, refresh)
  const first = subject.disposePicture()
  const second = subject.disposePicture()
  await Promise.resolve()
  const final = subject.disposePicture()
  const state = subject.snapshot()
  assert.equal(state.pictureAlive, false)
  assert.equal(state.carouselTimer, carousel)
  assert.equal(state.innerRefreshTimer, refresh)
  assert.equal(final.terminal, true)
  assert.equal(final.items.find(item => item.id === 'picture:carousel').attempts, 2)
  assert.equal(final.items.find(item => item.id === 'picture:carousel').completion, 'released')
  controls.push({ kind, attempts, first, second, final, ownerCarouselHandleRetained: state.carouselTimer === carousel, ownerRefreshHandleRetained: state.innerRefreshTimer === refresh })
}
const sha = value => createHash('sha256').update(value).digest('hex')
const result = { executionLayer: '冻结r003真实disposePicture方法体与真实CleanupScope，clearInterval采用明确before-effect受控seam，对象/数字句柄比较。未执行浏览器或测量堆内存。', sources: { picture: sha(source), cleanup: sha(cleanupSource), disposePictureMethod: sha(initializer) }, controls, assertions: 'pass' }
await fs.writeFile(path.join(output, 'picture-dispose-control-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify({ assertions: result.assertions, controls: controls.map(({ kind, ownerCarouselHandleRetained, ownerRefreshHandleRetained }) => ({ kind, ownerCarouselHandleRetained, ownerRefreshHandleRetained })) }) + '\n')
