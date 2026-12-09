import hashlib
import json
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-output-r001'
prototype = out / 'prototype'
source = 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs'
old_path = session / 'copy-dependency-repair-before-r001/check.mjs'
old_sha = '77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09'
new_sha = 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc'
sha = lambda value: hashlib.sha256(value).hexdigest()
def ref(path):
    return {'path': str(path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': sha(path.read_bytes())}

anchor = "    'core/core-frontend/src/custom-component/filter-copy/query-single-select-carrier.ts',\n"
addition = "    'core/core-frontend/src/custom-component/filter-copy/query-json-data.ts',\n"
old = old_path.read_bytes()
new = (root / source).read_bytes()
assert sha(old) == old_sha and sha(new) == new_sha
assert old.count(anchor.encode()) == 1
assert old.replace(anchor.encode(), (anchor + addition).encode(), 1) == new
readback = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json'
record = {
    'schema_version': 's049_s048_source_evolution_v1',
    'evolution_id': 'SP007-S050-S048-COPY-QUERY-JSON-DATA-r001',
    'source_path': source,
    'old_sha256': old_sha,
    'new_sha256': new_sha,
    'parent_readback': ref(readback),
    'original_bytes': ref(old_path),
    'before_manifest': ref(session / 'copy-dependency-repair-before-r001/manifest.json'),
    'patch': ref(session / 'builder-copy-dependency-repair-r001/single-file.patch'),
    'authorization_refs': [ref(session.parent / 'authority.md'), ref(session.parent / 'goal-r001.md'), ref(session / 'copy-dependency-repair-admission-r001.json')],
    'change': {'anchor_line': anchor, 'insert_line': addition, 'insertions': 1, 'deletions': 0},
    'claim_ceiling': '只识别已授权单行复制依赖维护源版本；原39案/184子轨迹/九演进负控及业务oracle由各自原入口验证'
}
record_path = prototype / 's048-source-evolution-r001.json'
record_path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
record_sha = sha(record_path.read_bytes())
helper = r'''import assert from 'node:assert/strict'
import { readFile, lstat, realpath } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SOURCE_PATH = '__SOURCE__'
const OLD_SHA = '__OLD__'
const NEW_SHA = '__NEW__'
const READBACK_PATH = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json'
const READBACK_SHA = 'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a'
const RECORD_SHA = '__RECORD__'
const sha = value => createHash('sha256').update(value).digest('hex')
const demand = (condition, detail) => assert.ok(condition, 'S048_SOURCE_DRIFT:' + detail)

async function readLocal(root, relative, detail) {
  demand(typeof relative === 'string' && !path.isAbsolute(relative), detail + '_PATH')
  demand(!relative.split(/[\\/]/).includes('..'), detail + '_PATH')
  const filename = path.resolve(root, relative)
  try {
    const stat = await lstat(filename)
    demand(stat.isFile() && !stat.isSymbolicLink(), detail + '_FILE')
    const canonicalRoot = await realpath(root)
    demand((await realpath(filename)).startsWith(canonicalRoot + path.sep), detail + '_ROOT')
    return await readFile(filename)
  } catch (error) {
    if (error.code === 'ENOENT') demand(false, detail + '_MISSING')
    throw error
  }
}

/** Resolves one fixed maintenance evolution while preserving the frozen parent object. */
export async function resolveS048SourceBinding(root, original) {
  demand(original.source.path === SOURCE_PATH && original.source.sha256 === OLD_SHA, 'PARENT_SOURCE')
  demand(original.readback.path === READBACK_PATH && original.readback.sha256 === READBACK_SHA, 'PARENT_READBACK')
  const parentBytes = await readLocal(root, READBACK_PATH, 'READBACK')
  demand(sha(parentBytes) === READBACK_SHA, 'READBACK_BYTES')
  const parent = JSON.parse(parentBytes)
  demand(parent.source.path === SOURCE_PATH && parent.source.sha256 === OLD_SHA, 'READBACK_SOURCE')
  const bytes = await readLocal(root, SOURCE_PATH, 'SOURCE')
  const actualSha = sha(bytes)
  const actualSource = { path: SOURCE_PATH, sha256: actualSha }
  const parentRef = { path: READBACK_PATH, sha256: READBACK_SHA }
  if (actualSha === OLD_SHA) {
    return { source: actualSource, source_refs: [actualSource, parentRef], identity: { version: 's048-original', parent_source: original.source, executed_source: actualSource } }
  }
  demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')
  const recordPath = path.relative(root, fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url))).split(path.sep).join('/')
  const recordBytes = await readLocal(root, recordPath, 'EVOLUTION_RECORD')
  demand(sha(recordBytes) === RECORD_SHA, 'EVOLUTION_RECORD_IDENTITY')
  const record = JSON.parse(recordBytes)
  demand(record.schema_version === 's049_s048_source_evolution_v1' && record.source_path === SOURCE_PATH && record.old_sha256 === OLD_SHA && record.new_sha256 === NEW_SHA, 'EVOLUTION_BINDING')
  const refs = [actualSource, parentRef, { path: recordPath, sha256: RECORD_SHA }]
  for (const ref of [record.original_bytes, record.before_manifest, record.patch, ...record.authorization_refs]) {
    demand(ref.serialization === 'raw_bytes', 'REF_SERIALIZATION')
    const refBytes = await readLocal(root, ref.path, 'EVOLUTION_REF')
    demand(sha(refBytes) === ref.sha256, 'EVOLUTION_REF_BYTES')
    refs.push({ path: ref.path, sha256: ref.sha256 })
  }
  const originalBytes = await readLocal(root, record.original_bytes.path, 'ORIGINAL')
  demand(sha(originalBytes) === OLD_SHA, 'ORIGINAL_BYTES')
  const anchor = Buffer.from(record.change.anchor_line)
  const insertion = Buffer.from(record.change.insert_line)
  const position = originalBytes.indexOf(anchor)
  demand(position >= 0 && originalBytes.indexOf(anchor, position + 1) === -1, 'INSERT_ANCHOR')
  demand(record.change.insertions === 1 && record.change.deletions === 0, 'INSERT_COUNT')
  const expectedNew = Buffer.concat([originalBytes.subarray(0, position + anchor.length), insertion, originalBytes.subarray(position + anchor.length)])
  demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')
  return {
    source: actualSource,
    source_refs: refs,
    identity: { version: record.evolution_id, parent_source: original.source, executed_source: actualSource, record: { path: recordPath, sha256: RECORD_SHA }, exact_one_line: true }
  }
}
'''.replace('__SOURCE__', source).replace('__OLD__', old_sha).replace('__NEW__', new_sha).replace('__RECORD__', record_sha)
(prototype / 's048-source-binding.mjs').write_text(helper)

checks = []
def case(identity, variant, expected, mutation=None):
    checks.append({'id': identity, 'source_variant': variant, 'mutation': mutation, 'expected': expected, 'input_ref': {'parent': ref(readback), 'old_bytes': ref(old_path), 'new_bytes': {'path': source, 'serialization': 'raw_bytes', 'sha256': new_sha}, 'evolution_record': {'path': str(record_path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': record_sha}}, 'contract_verdict': 'valid', 'execution_status': 'NOT_RUN'})
case('SB-001-OLD', 'old', {'accepted': True, 'version': 's048-original', 'source_sha256': old_sha})
case('SB-002-OLD-WITHOUT-RECORD', 'old', {'accepted': True, 'version': 's048-original', 'source_sha256': old_sha}, {'target': 'record', 'operation': 'delete'})
case('SB-003-NEW', 'new', {'accepted': True, 'version': record['evolution_id'], 'source_sha256': new_sha, 'exact_one_line': True})
mutations = [
    ('UNKNOWN-BYTE', {'target': 'source', 'operation': 'append-newline'}, 'UNKNOWN_BYTES'),
    ('UNKNOWN-SECOND-EDIT', {'target': 'source', 'operation': 'replace', 'old': 'const tests = new Map()', 'new': 'const tests = new Map() // unregistered'}, 'UNKNOWN_BYTES'),
    ('MISSING-RECORD', {'target': 'record', 'operation': 'delete'}, 'EVOLUTION_RECORD_MISSING'),
    ('WRONG-RECORD-OLD', {'target': 'record', 'operation': 'json-set', 'path': ['old_sha256'], 'value': '0'*64}, 'EVOLUTION_RECORD_IDENTITY'),
    ('WRONG-RECORD-NEW', {'target': 'record', 'operation': 'json-set', 'path': ['new_sha256'], 'value': '0'*64}, 'EVOLUTION_RECORD_IDENTITY'),
    ('WRONG-RECORD-PATH', {'target': 'record', 'operation': 'json-set', 'path': ['source_path'], 'value': 'wrong-source.mjs'}, 'EVOLUTION_RECORD_IDENTITY'),
    ('UNREGISTERED-MAPPING', {'target': 'record', 'operation': 'json-set', 'path': ['second_mapping'], 'value': {'old_sha256': old_sha, 'new_sha256': '0'*64}}, 'EVOLUTION_RECORD_IDENTITY'),
    ('WRONG-PARENT-SHA', {'target': 'parent', 'operation': 'json-set', 'path': ['source','sha256'], 'value': '0'*64}, 'PARENT_SOURCE'),
    ('WRONG-PARENT-PATH', {'target': 'parent', 'operation': 'json-set', 'path': ['source','path'], 'value': 'wrong-source.mjs'}, 'PARENT_SOURCE'),
    ('WRONG-READBACK-SHA', {'target': 'parent', 'operation': 'json-set', 'path': ['readback','sha256'], 'value': '0'*64}, 'PARENT_READBACK'),
    ('WRONG-READBACK-PATH', {'target': 'parent', 'operation': 'json-set', 'path': ['readback','path'], 'value': '../wrong.json'}, 'PARENT_READBACK'),
    ('READBACK-BYTE', {'target': 'readback', 'operation': 'append-newline'}, 'READBACK_BYTES'),
    ('ORIGINAL-BYTE', {'target': 'original_bytes', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('BEFORE-MANIFEST-BYTE', {'target': 'before_manifest', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('PATCH-BYTE', {'target': 'patch', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('AUTHORITY-BYTE', {'target': 'authorization_refs.0', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('GOAL-BYTE', {'target': 'authorization_refs.1', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('ADMISSION-BYTE', {'target': 'authorization_refs.2', 'operation': 'append-newline'}, 'EVOLUTION_REF_BYTES'),
    ('SOURCE-SYMLINK', {'target': 'source', 'operation': 'symlink-same-bytes'}, 'SOURCE_FILE'),
    ('PROOF-SYMLINK', {'target': 'original_bytes', 'operation': 'symlink-same-bytes'}, 'EVOLUTION_REF_FILE')
]
for number, (name, mutation, detail) in enumerate(mutations, 4):
    case('SB-' + str(number).zfill(3) + '-' + name, 'new', {'accepted': False, 'error_prefix': 'S048_SOURCE_DRIFT:', 'error_detail': detail}, mutation)
package = {'schema_version': 's050_s048_source_binding_cases_v1', 'session_id': 'DE-EXEC-S050', 'review_identity': {'next_round': 3, 'max_rounds': 3}, 'authority': ref(session / 'source-binding-design-intake-r001.md'), 'record': {'path': str(record_path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': record_sha}, 'cases': checks, 'original_case_package': ref(session / 'cases-r002.json'), 'original_case_count': 290, 'source_identity_only': True, 'integrations': [{'id': 'SB-INTEGRATION-LEGACY-RED', 'entry': '原S049 checkChild源断言', 'input_source': {'path': source, 'sha256': new_sha}, 'expected_error': 'S048_SOURCE_DRIFT', 'durable_real_entry': ref(session / 'normal-default57-r002/s049-failure-summary.json')}, {'id': 'SB-INTEGRATION-AUTHORIZED-NEW', 'entry': 'S049 executeTrace→checkChild→真实S048子进程', 'trace_id': 'S049-REGRESSION-S048/default', 'expected': {'contract_verdict': 'valid', 'execution_verdict': 'ok', 'behavior_verdict': 'pass', 'case_count': 39, 'top_level_subtraces': 184, 'dependency_negative_controls': 9, 'actual_source_sha256': new_sha, 'source_read_set_drift': []}}], 'fixture_policy': '原registry、fixture、expected、290身份及业务oracle保持；本组是维护源身份正反例', 'serialization': '所有文件ref和演进record均raw_bytes SHA-256；逐案identity可按canonical_json索引'}
(session / 'source-binding-cases-r001.json').write_text(json.dumps(package, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({'cases': len(checks), 'record_sha256': record_sha, 'one_line_exact': True}, ensure_ascii=False))
