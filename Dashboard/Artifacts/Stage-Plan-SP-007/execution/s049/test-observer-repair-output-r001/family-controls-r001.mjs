import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { runResourceTrace } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs'

const registry = await loadRegistry()
const selected = [
  ['rich-text', 'richtext/editor-remove'],
  ['g2', 'g2-owned/instance-destroy'],
  ['s2', 's2/instance-destroy'],
  ['l7', 'map/scene-destroy'],
  ['l7plot', 'map/view-destroy'],
  ['wrapper', 'wrapper/old-handle-first'],
  ['thin', 'filter-renderer/race-timer'],
  ['receiver', 'wrapper/receiver-unregister']
]
const rows = []
for (const [family, slot] of selected) {
  const trace = registry.traces.find(value => value.parameters.slot_id === slot && value.parameters.order === 'handle-then-unmount')
  if (!trace) {
    rows.push({ family, slot, execution: 'error', error: 'CONTROL_TRACE_NOT_FOUND' })
    continue
  }
  for (const mutation of [undefined, 'dispose', 'replace']) {
    const fixture = structuredClone(registry.materialized_fixtures[trace.fixture_id])
    try {
      const result = await runResourceTrace(trace, fixture, registry, mutation ? { successor_mutation: mutation } : {})
      const violation = result.violations.find(value => value.predicate === 'no_new_generation_mutation')
      const observed = result.observations.no_new_generation_mutation
      assert.equal(observed, mutation ? false : true, 'REAL_SUCCESSOR_CONTROL_NOT_DETECTED')
      assert.equal(!!violation, !!mutation, 'REAL_SUCCESSOR_PREDICATE_MISSING')
      rows.push({ family, trace_id: trace.id, mutation: mutation || 'none', execution: 'ok', observed, matching_violation: violation || null, successor: result.observations.successor || result.observations.receiver_successor, cleanup: result.cleanup })
    } catch (error) {
      rows.push({ family, trace_id: trace.id, mutation: mutation || 'none', execution: 'error', error: error.stack, cleanup: error.qualityReport })
    }
  }
}
const report = { schema_version: 's049_real_family_successor_controls_v1', rows, all_expected: rows.every(row => row.execution === 'ok') }
await writeFile(new URL('./family-controls-r001.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
process.exitCode = report.all_expected ? 0 : 1
