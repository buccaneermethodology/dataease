import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
const out = path.dirname(fileURLToPath(import.meta.url))
const root = "/Users/xiaomei/Documents/projects/dataease"
const { createStoreHarness } = await import(path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability/harness.mjs'))
const globals = ['window', 'document', 'performance', '__s049Harness', '__VUE_HMR_RUNTIME__']
const report = { schema_version: 's051_design_probe_controls_v1', results: [] }
for (const [name, options, fingerprint] of [
  ['unknown_import', { extraImport: 'test:s051_unknown' }, 'UNKNOWN_IMPORT:test:s051_unknown'],
  ['load_failure', { failAt: 'load' }, 'CONTROLLED_LOAD_FAILURE']
]) {
  const before = new Map(globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  let caught
  try { const unexpected = await createStoreHarness(undefined, options); await unexpected.cleanup(); throw Error('EXPECTED_LOADER_FAILURE_MISSING') } catch (error) { caught = error }
  assert.ok(caught.message.includes(fingerprint), 'WRONG_EXECUTION_FAILURE:' + caught.message)
  for (const key of globals) assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, key), before.get(key), 'GLOBAL_NOT_RESTORED:' + key)
  report.results.push({ case_id: 'S051-C10', control: name, classification: 'execution_failure_not_business_red', fingerprint, globals_restored: true, verdict: 'pass' })
}
const restored = await createStoreHarness()
await restored.cleanup()
report.results.push({ case_id: 'S051-C10', control: 'normal_load_after_failures', verdict: 'pass' })
await writeFile(path.join(out, 'controls-result-r001.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
