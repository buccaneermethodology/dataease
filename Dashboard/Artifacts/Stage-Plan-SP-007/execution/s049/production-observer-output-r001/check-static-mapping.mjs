import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const repository = process.cwd()
const testRoot = 'core/core-frontend/tests/quality/s049-paste-reliability'
const outputRoot = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-observer-output-r001'
const moduleAt = name => import(pathToFileURL(path.join(repository, testRoot, name)).href)
const { loadRegistry, sha } = await moduleAt('registry.mjs')
const { productionCleanupRoles } = await moduleAt('observation-evidence.mjs')
const { planFor } = await moduleAt('resource-traces.mjs')
const { instrumentExpressions, instrumentCleanupInspection } = await moduleAt('resource-harness.mjs')
const require = createRequire(path.join(repository, 'core/core-frontend/package.json'))
const { parse, compileScript } = require('@vue/compiler-sfc')
const babel = require('@babel/parser')
const registry = await loadRegistry()
const rows = []

for (const slot of registry.resource_slots) {
  const trace = registry.traces.find(trace => slot.trace_ids.includes(trace.id))
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  let row = { id: slot.id, producer_roles: productionCleanupRoles(slot.id), source: slot.source.path }
  try {
    const source = fs.readFileSync(slot.source.path, 'utf8')
    const plan = planFor(slot, fixture, source)
    const raw = fs.readFileSync(plan.path, 'utf8')
    const code = plan.path.endsWith('.vue')
      ? compileScript(parse(raw).descriptor, { id: 'slot-static', inlineTemplate: true }).content
      : raw
    const observed = instrumentExpressions(instrumentCleanupInspection(code, plan.path), plan.path, [plan])
    babel.parse(observed.contents, { sourceType: 'module', plugins: ['typescript'] })
    row = {
      ...row,
      actual_plan: plan,
      actual_source_sha256: sha(raw),
      static_sites: observed.sites.length,
      static_status: observed.sites.length ? 'anchored' : 'not_found',
      runtime_status: 'not_run'
    }
  } catch (error) {
    row.static_status = 'mapping_error'
    row.error = error.message
    row.runtime_status = 'not_run'
  }
  if (['wrapper', 'filter-renderer'].includes(slot.family))
    row.adapter_entry = slot.family === 'wrapper' ? 'wrapperSlot' : 'thinSlot'
  if (['carousel-selection-raf', 'carousel-background-node'].includes(slot.slot))
    row.report_mapping_limit = '两个独立副作用目前聚合于carousel:tooltip-hide，需运行逐副作用证据和独立审查'
  rows.push(row)
}

const counts = Object.fromEntries(
  [...new Set(rows.map(row => row.static_status))]
    .map(status => [status, rows.filter(row => row.static_status === status).length])
)
const result = {
  kind: '147个冻结slot的机械映射，实际运行事实待单独绑定',
  count: rows.length,
  counts,
  frozen_counts: { cases: registry.cases.length, traces: registry.traces.length,
    slots: registry.resource_slots.length, fixtures: Object.keys(registry.materialized_fixtures).length },
  registry_sha256: registry.materialized_registry_sha256,
  fixture_sha256: registry.materialized_fixtures_sha256,
  rows
}
fs.writeFileSync(path.join(repository, outputRoot, 'slot-mapping-static-r002.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify({ counts, unresolved: rows.filter(row => row.static_status !== 'anchored') }))
