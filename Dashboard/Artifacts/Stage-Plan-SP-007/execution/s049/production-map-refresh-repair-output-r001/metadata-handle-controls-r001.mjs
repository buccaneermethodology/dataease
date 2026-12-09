import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const output = path.dirname(fileURLToPath(import.meta.url))
const temporary = (await fs.readFile(path.join(output, 'tmp-location.txt'), 'utf8')).trim()
const frontend = path.join(temporary, 'source/core/core-frontend')
const sha = source => createHash('sha256').update(source).digest('hex')
async function loader(relative, expectedSha, marker, name) {
  const original = await fs.readFile(path.join(frontend, relative), 'utf8')
  assert.equal(sha(original), expectedSha)
  const offset = original.indexOf(marker)
  assert.ok(offset > 0)
  const derived = original.slice(0, offset) + '\nexport { load, sleep };\n'
  const filename = path.join(frontend, path.dirname(relative), name)
  await fs.writeFile(filename, derived)
  return { module: await import(pathToFileURL(filename)), source: { path: 'core/core-frontend/' + relative, sha256: sha(original), derivedSha256: sha(derived) } }
}
const maps = await loader('tests/filter-copy-mvp-maps/check.mjs', '0b0b8f3b8379c1c05fe2bef29cdd9dcd1023669c7446844e5a48f8d03d92981f', 'let passed = 0,', 'metadata-probe-loader.mjs')
const g2 = await loader('tests/filter-copy-mvp-renderers/check.mjs', '6de4643294e826328e8df17a78571618deccea7b182a0bb0bc0b0ca9b114da06', "for (const fault of ['draw',", 'metadata-probe-loader.mjs')

function readMetadata(handle) {
  try { return { returned: true, value: handle.metadata } }
  catch (error) { return { returned: false, error: error.message } }
}
function completeMaps(subject) {
  if (subject.layers.length) subject.layers.forEach(layer => layer.emit('inited'))
  else {
    subject.plots.forEach(plot => plot.emit('loaded'))
    subject.dots.forEach(dot => { dot.emit('add'); dot.emit('loaded') })
  }
}
const results = []
for (const family of ['map', 'g2']) {
  for (const retire of ['dispose', 'stale']) {
    const subject = family === 'map' ? await maps.module.load('map-flow', 'normal') : await g2.module.load('g2', null)
    const handles = []
    let oldCurrent = true
    try {
      const input = { kind: 'queried', request: subject.view, response: subject.response || subject.view }
      const prepare = async current => {
        const pending = subject.proxy.prepareFilterPaste(input, subject.binding, current)
        if (family === 'map') { await maps.module.sleep(15); completeMaps(subject) }
        const result = await pending
        assert.equal(result.ok, true)
        handles.push(result.handle)
        return result.handle
      }
      const first = await prepare(() => oldCurrent)
      const metadata = first.metadata
      assert.equal(first.metadata, metadata)
      if (retire === 'dispose') first.dispose()
      else oldCurrent = false
      const beforeSuccessor = readMetadata(first)
      const second = await prepare(() => true)
      const afterSuccessor = readMetadata(first)
      const successorMetadata = readMetadata(second)
      assert.equal(beforeSuccessor.returned, false)
      assert.equal(afterSuccessor.returned, false)
      const expectedError = family === 'map' ? 'paste_map_cancelled' : 'paste_cancelled'
      assert.equal(beforeSuccessor.error, expectedError)
      assert.equal(afterSuccessor.error, expectedError)
      assert.equal(successorMetadata.returned, true)
      results.push({ family, retire, beforeSuccessor, afterSuccessor, sameOldMetadataAfterSuccessor: afterSuccessor.value === metadata, successorMetadataReturned: successorMetadata.returned, effects: subject.effects.length, oldCurrent })
    } finally {
      handles.forEach(handle => handle.dispose())
      subject.unmount()
    }
  }
  const subject = family === 'map' ? await maps.module.load('map-flow', 'normal') : await g2.module.load('g2', null)
  let requestCurrent = true, retired = false, unmounted = false
  const key = 'candidate-1'
  let activeKey = key
  const originalWrapperCurrent = () => !retired && (subject.binding.current.value.phase === 'active' ? !unmounted && activeKey === key : requestCurrent)
  let handle
  try {
    const pending = subject.proxy.prepareFilterPaste({ kind: 'queried', request: subject.view, response: subject.response || subject.view }, subject.binding, originalWrapperCurrent)
    if (family === 'map') { await maps.module.sleep(15); completeMaps(subject) }
    const result = await pending
    assert.equal(result.ok, true)
    handle = result.handle
    const before = handle.metadata
    subject.binding.current.value = { ...subject.binding.current.value, phase: 'active' }
    requestCurrent = false
    assert.equal(originalWrapperCurrent(), true)
    const after = readMetadata(handle)
    assert.equal(after.returned, true)
    assert.equal(after.value, before)
    results.push({ family, scenario: 'adopted-request-settled', originalWrapperCurrent: originalWrapperCurrent(), metadataReturned: true, metadataIdentityStable: true, effects: subject.effects.length })
  } finally {
    retired = true
    handle?.dispose()
    unmounted = true
    subject.unmount()
  }
}
const result = {
  executionLayer: '冻结legacy-regression-tests-r001 harness的原load函数前缀，派生只读装载模块到自有tmp，原317 runner及源码未改。真实SFC prepare/dispose/getter，SDK/DOM沿原受控seam。两次prepare及active调用为额外有界控制。',
  sources: [maps.source, g2.source], results
}
await fs.writeFile(path.join(output, 'metadata-handle-control-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify(results.map(({ family, retire, scenario, beforeSuccessor, afterSuccessor, metadataIdentityStable }) => ({ family, retire, scenario, beforeSuccessorReturned: beforeSuccessor?.returned, beforeSuccessorError: beforeSuccessor?.error, afterSuccessorReturned: afterSuccessor?.returned, metadataIdentityStable }))) + '\n')
