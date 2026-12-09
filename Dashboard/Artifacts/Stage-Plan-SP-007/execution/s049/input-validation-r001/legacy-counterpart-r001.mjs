import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const output = path.dirname(new URL(import.meta.url).pathname)
const state = JSON.parse(fs.readFileSync(path.join(output, 'source-audit-r001.json')))
const base = path.join(state.frontend, 'tests/quality/s049-paste-reliability')
const { loadRegistry } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const { runResourceTrace } = await import(pathToFileURL(path.join(base, 'resource-traces.mjs')))
const registry = await loadRegistry()
const next = JSON.parse(fs.readFileSync(path.join(output, 'independent-materialized-r005.json')))
const selected = next.traces.filter(trace => trace.parameters.resource_applicability === 'conditional_absence')
const results = []
for (const absent of selected) {
  const counterpart = registry.traces.find(trace => trace.id === absent.parameters.positive_counterpart_trace_ids[0])
  assert.ok(counterpart)
  assert.equal(counterpart.parameters.order, absent.parameters.order)
  assert.equal(counterpart.parameters.fault.timing, 'before-effect')
  let observed
  try {
    const result = await runResourceTrace(counterpart, registry.materialized_fixtures[counterpart.fixture_id], registry)
    observed = { trace_id: counterpart.id, absence_trace_id: absent.id, execution: 'ok', result }
  } catch (error) { observed = { trace_id: counterpart.id, absence_trace_id: absent.id, execution: 'error', error: error.stack } }
  results.push(observed)
  fs.writeFileSync(path.join(output, 'legacy-counterpart-results-r001.json'), JSON.stringify(results, null, 2))
}
console.log(JSON.stringify(results.map(row => ({ trace_id: row.trace_id, execution: row.execution, injection: row.result?.injection, violation_count: row.result?.violations.length }))))
