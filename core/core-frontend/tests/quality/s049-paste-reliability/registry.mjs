import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const frontend = fileURLToPath(new URL('../../../', import.meta.url))
export const root = path.resolve(frontend, '../..')
export const authority = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
export const frozen = {
  [`${authority}/design-r003.md`]:
    '251f9f583a85b4e5d58b8561da8bb4a5c1af83ff4143ec3819544b109fd6604c',
  [`${authority}/cases-r004.json`]:
    'b5ef0382fe5973d2b286fc1e9a1dafc25ba483df16b13d4a707c4c7e4816745b',
  [`${authority}/cases-r005.json`]:
    '5559db276ba2c6064764eede3e176172c4a363f342ef733a70693575a760e2a4',
  [`${authority}/source-trace-r005.json`]:
    '784691ed852db92fdc730b13c85a129e0fb5162b536e2340da2e6fafa2460a2f',
  [`${authority}/input-rebaseline-output-r001/materialize-r005.py`]:
    '5e776d080ee145b780e21f3c7c30990fd9bb373d0afd8cb43c9b70377eeb78c3'
}
export const sha = value => createHash('sha256').update(value).digest('hex')
export const canonical = value => {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonical(value[key])])
    )
  return value
}
export const canonicalSha = value => sha(JSON.stringify(canonical(value)))
let cached
export async function loadRegistry() {
  if (cached) return cached
  for (const [relative, expected] of Object.entries(frozen))
    assert.equal(
      sha(await readFile(path.join(root, relative))),
      expected,
      `FROZEN_DRIFT:${relative}`
    )
  const script = [
    'import importlib.util,json,pathlib,sys',
    'if sys.flags.optimize: raise RuntimeError("OPTIMIZED_PYTHON_FORBIDDEN")',
    `p=pathlib.Path(${JSON.stringify(
      path.join(root, authority, 'input-rebaseline-output-r001/materialize-r005.py')
    )})`,
    's=importlib.util.spec_from_file_location("frozen",p)',
    'm=importlib.util.module_from_spec(s)',
    's.loader.exec_module(m)',
    'd,parent=m.read_package(p.parent.parent/"cases-r005.json")',
    'r=m.materialize(d,parent)',
    'm.validate(d,parent,r)',
    'print(json.dumps(r,ensure_ascii=False))'
  ].join('\n')
  const result = spawnSync('python3', ['-B', '-c', script], {
    cwd: root,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024
  })
  if (result.error || result.status !== 0)
    throw Error(`MATERIALIZER_EXECUTION:${result.error?.message || result.stderr}`)
  const registry = JSON.parse(result.stdout)
  assert.equal(registry.traces.length, 733)
  assert.equal(registry.cases.length, 89)
  assert.equal(Object.keys(registry.materialized_fixtures).length, 51)
  assert.equal(new Set(registry.traces.map(trace => trace.id)).size, 733)
  assert.equal(canonicalSha(registry.traces), registry.materialized_registry_sha256)
  assert.equal(canonicalSha(registry.materialized_fixtures), registry.materialized_fixtures_sha256)
  for (const trace of registry.traces) {
    assert.equal(
      canonicalSha(registry.materialized_fixtures[trace.fixture_id]),
      trace.fixture_sha256
    )
    assert.ok(registry.cases.find(item => item.id === trace.case_id)?.trace_ids.includes(trace.id))
  }
  const derived = JSON.parse(
    await readFile(
      path.join(frontend, 'tests/quality/s049-paste-reliability/fixtures-r001.json'),
      'utf8'
    )
  )
  assert.equal(derived.schema_version, 's049_derived_fixture_inputs_v1', 'DERIVED_FIXTURE_SCHEMA')
  assert.equal(
    derived.registry_sha256,
    registry.materialized_registry_sha256,
    'DERIVED_REGISTRY_DRIFT'
  )
  assert.equal(
    derived.fixtures_sha256,
    registry.materialized_fixtures_sha256,
    'DERIVED_FIXTURE_REGISTRY_DRIFT'
  )
  assert.equal(derived.fixtures.length, 51, 'DERIVED_FIXTURE_OMISSION')
  assert.deepEqual(
    derived.fixtures.map(fixture => fixture.id),
    Object.keys(registry.materialized_fixtures),
    'DERIVED_FIXTURE_IDENTITY'
  )
  assert.deepEqual(derived.frozen, frozen, 'DERIVED_FROZEN_REFS')
  for (const fixture of derived.fixtures)
    assert.equal(
      canonicalSha(fixture.value),
      canonicalSha(registry.materialized_fixtures[fixture.id]),
      'DERIVED_FIXTURE_VALUE_DRIFT'
    )
  assert.deepEqual(
    derived.traces,
    registry.traces.map(({ id, case_id, fixture_id, fixture_sha256, argv }) => ({
      id,
      case_id,
      fixture_id,
      fixture_sha256,
      argv
    })),
    'DERIVED_TRACE_BINDING_DRIFT'
  )
  const s048ReadbackPath = authority + '/s048-final-count-readback-r001.json'
  const s048ReadbackBytes = await readFile(path.join(root, s048ReadbackPath))
  assert.equal(
    sha(s048ReadbackBytes),
    'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a',
    'S048_READBACK_DRIFT'
  )
  const s048Readback = JSON.parse(s048ReadbackBytes)
  const s048Final = s048Readback.entries.filter(
    entry => entry.case_count === 39 && entry.top_level_subtrace_count === 184
  )
  assert.equal(s048Final.length, 2, 'S048_FINAL_BASELINE_MISSING')
  assert.deepEqual(s048Final[0].cases, s048Final[1].cases, 'S048_FINAL_LABELS_DISAGREE')
  registry.s048_regression = {
    source: s048Readback.source,
    case_sha256: s048Final[0].case_sha256,
    cases: s048Final[0].cases,
    case_count: 39,
    top_level_subtrace_count: 184,
    readback: { path: s048ReadbackPath, sha256: sha(s048ReadbackBytes) }
  }
  const freeze = value => {
    if (value && typeof value === 'object') {
      for (const item of Object.values(value)) freeze(item)
      Object.freeze(value)
    }
    return value
  }
  cached = freeze(registry)
  return registry
}

export function selectTraces(registry, { caseId, traceId } = {}) {
  const selected = registry.traces.filter(
    trace => (!caseId || trace.case_id === caseId) && (!traceId || trace.id === traceId)
  )
  assert.ok(selected.length, 'UNKNOWN_CASE_OR_TRACE')
  if (traceId) assert.equal(selected.length, 1, 'DUPLICATE_TRACE')
  assert.equal(new Set(selected.map(trace => trace.id)).size, selected.length, 'DUPLICATE_TRACE')
  return selected
}
