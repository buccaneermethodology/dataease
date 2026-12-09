import assert from 'node:assert/strict'
import { build } from 'esbuild'
import vm from 'node:vm'
export async function observePureFailures(source, sourcePath, cases) {
  const counts = { request: 0, store: 0, snapshot: 0 }
  const reject = kind => {
    counts[kind]++
    throw Error(`FORBIDDEN_${kind.toUpperCase()}_SIDE_EFFECT`)
  }
  const built = await build({
    stdin: {
      contents: source,
      sourcefile: sourcePath,
      resolveDir: new URL('../../src/custom-component/filter-copy/', import.meta.url).pathname,
      loader: 'ts'
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    plugins: [
      {
        name: 'forbidden-ports',
        setup(builder) {
          builder.onResolve({ filter: /.*/ }, args => ({ path: args.path, external: true }))
        }
      }
    ]
  })
  const module = { exports: {} }
  const context = vm.createContext({
    module,
    exports: module.exports,
    fetch: () => reject('request'),
    XMLHttpRequest: function () {
      reject('request')
    },
    require: name => {
      if (/snapshot/i.test(name)) return { recordSnapshotCache: () => reject('snapshot') }
      if (/store|pinia/i.test(name)) return { write: () => reject('store') }
      reject('request')
    }
  })
  vm.runInContext(built.outputFiles[0].text, context, { filename: sourcePath, timeout: 1000 })
  // Inputs are created in the same realm as the helper. Its intentional JSON prototype guard
  // must not mistake a cross-realm Object.prototype for invalid fixture data.
  for (const item of cases) {
    context.inputJSON = JSON.stringify(item.input)
    const input = vm.runInContext('JSON.parse(inputJSON)', context)
    const before = JSON.stringify(input)
    const result = module.exports.prepareTextSingleSelectValueState(input)
    assert.equal(result.status, item.expected.status, item.case_id)
    assert.equal(result.carrier, null)
    assert.equal(result.runtime, null)
    assert.equal(JSON.stringify(input), before)
  }
  assert.deepEqual(counts, { request: 0, store: 0, snapshot: 0 }, 'actual observed side effects')
  return {
    counts,
    cases_executed: cases.length,
    scope: 'actual pure helper export only; no component/Pinia/HTTP acceptance'
  }
}
export async function checkPurePollution(source, sourcePath, cases) {
  const baseline = await observePureFailures(source, sourcePath, cases)
  const anchor = '  const { snapshot, expectedBinding } = input'
  assert.ok(source.includes(anchor), 'unique helper invocation anchor')
  const mutations = {
    request: `  fetch('https://forbidden.invalid/')`,
    store: `  require('test:store').write()`,
    snapshot: `  require('test:snapshot').recordSnapshotCache()`
  }
  for (const [kind, call] of Object.entries(mutations)) {
    await assert.rejects(
      observePureFailures(source.replace(anchor, call + '\n' + anchor), sourcePath, cases),
      new RegExp(`FORBIDDEN_${kind.toUpperCase()}_SIDE_EFFECT`)
    )
  }
  return { ...baseline, pollution_controls_detected: Object.keys(mutations) }
}
