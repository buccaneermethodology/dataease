import hashlib
import json
import os
from pathlib import Path
import shutil

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-routing-output-r001'
healthy = out / 'healthy-tree'
base = session / 'pre-review-probes-r003/replay-tree'
if healthy.exists():
    raise RuntimeError('健康候选树必须原先不存在')
shutil.copytree(base, healthy, symlinks=True)
folder = Path('core/core-frontend/tests/quality/s049-paste-reliability')
maintained = healthy / folder
for name in ['s048-source-binding.mjs', 's048-source-evolution-r001.json']:
    shutil.copyfile(session / 'source-binding-output-r001/prototype' / name, maintained / name)

original = (session / 'source-binding-output-r001/probe-contract.mjs').read_text()
imports = original[:original.index('const root = process.cwd()')]
imports = imports.replace('mkdir, copyFile, mkdtemp, rm, symlink', 'mkdir, mkdtemp, rm, symlink, realpath')
imports += "import { tmpdir } from 'node:os'\n"
body = original[original.index('const cases ='):original.index('const report = { argv:')]
body = body.replace("path.join(output, '../source-binding-cases-r001.json')", "path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json')")
body = body.replace("path.join(output, 'prototype/s048-source-evolution-r001.json')", "fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url))")
body = body.replace("const newBytes = await readFile(path.join(root, record.source_path))", "const anchor = Buffer.from(record.change.anchor_line)\nconst position = oldBytes.indexOf(anchor)\nassert.ok(position >= 0 && oldBytes.indexOf(anchor, position + 1) === -1, 'FROZEN_NEW_ANCHOR')\nconst newBytes = Buffer.concat([oldBytes.subarray(0, position + anchor.length), Buffer.from(record.change.insert_line), oldBytes.subarray(position + anchor.length)])\nassert.equal(sha(newBytes), record.new_sha256, 'FROZEN_NEW_BYTES')")
body = body.replace("path.join(output, '.binding-contract-')", "path.join(tmpdir(), 's049-source-binding-controls-')")
body = body.replace("path.join(output, 'prototype/s048-source-binding.mjs')", "fileURLToPath(new URL('./s048-source-binding.mjs', import.meta.url))")
body = body.replace('const cases = JSON.parse(await readFile(', 'const casesBytes = await readFile(', 1)
body = body.replace("'utf8'))\nconst recordBytes", "'utf8')\nassert.equal(createHash('sha256').update(casesBytes).digest('hex'), '6cefafd4b1e66b549e6e97eb1a294446f754f685c19f2308a35411367fc1a87d', 'FROZEN_BINDING_CASE_DRIFT')\nconst cases = JSON.parse(casesBytes)\nconst recordBytes", 1)
body = body.replace('const results = []\nlet cleaned = false', '''const results = []
const persistentFiles = [
  fileURLToPath(import.meta.url),
  fileURLToPath(new URL('./s048-source-binding.mjs', import.meta.url)),
  fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url)),
  path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json'),
  ...[record.parent_readback, record.original_bytes, record.before_manifest, record.patch, ...record.authorization_refs].map(ref => path.join(root, ref.path))
]
const sourceRefs = []
for (const filename of new Set(persistentFiles)) sourceRefs.push({ path: path.relative(root, filename), sha256: sha(await readFile(filename)) })
const testedHelper = sourceRefs.find(ref => ref.path.endsWith('/s048-source-binding.mjs'))
let currentCase
let currentInputSha
let failure
let cleaned = false''')
body = body.replace("for (const item of cases.cases) {", "for (const item of cases.cases) {\n    currentCase = item.id")
body = body.replace("    const parentBefore = JSON.stringify(original)", "    currentInputSha = sha(await readFile(path.join(temp, record.source_path)))\n    const parentBefore = JSON.stringify(original)")
body = body.replace("results.push({ id: item.id,", "results.push({ id: item.id, input_sha256: currentInputSha,")
body = body.replace("} finally {\n  await rm(temp", "} catch (error) {\n  failure = error\n  results.push({ id: currentCase, input_sha256: currentInputSha, contract_verdict: 'valid', execution_verdict: 'ok', behavior_verdict: 'fail', fingerprint: error.message })\n} finally {\n  await rm(temp")
ending = '''
const report = {
  expected_count: 23,
  executed: results.length,
  passed: results.filter(row => row.behavior_verdict === 'pass').length,
  results,
  tested_helper: testedHelper,
  source_refs: sourceRefs,
  fixture_new_sha256: sha(newBytes),
  cleanup: { temp_removed: cleaned }
}
for (const ref of sourceRefs) assert.equal(sha(await readFile(path.join(root, ref.path))), ref.sha256, 'CONTROL_PERSISTENT_SOURCE_DRIFT')
if (failure) {
  failure.observations = { s048_source_binding_controls: report }
  failure.qualityReport = report.cleanup
  failure.sourceRefs = sourceRefs
  throw failure
}
assert.equal(report.executed, 23, 'SOURCE_BINDING_CONTROL_OMISSION')
assert.equal(report.passed, 23, 'SOURCE_BINDING_CONTROL_FAILED')
return report
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')
  try { console.log(JSON.stringify(await runS048SourceBindingControls(root))) }
  catch (error) { console.error(error); console.error(JSON.stringify(error.observations || {})); process.exitCode = 1 }
}
'''
controller = imports + '\nexport async function runS048SourceBindingControls(root) {\n' + body + ending
(maintained / 'check-s048-source-binding.mjs').write_text(controller)
(out / 'controller-source.mjs').write_text(controller)
check = (session / 'source-binding-output-r001/prototype/check-logical-candidate.mjs').read_text()
check = check.replace("import { resolveS048SourceBinding } from './s048-source-binding.mjs'", "import { resolveS048SourceBinding } from './s048-source-binding.mjs'\nimport { runS048SourceBindingControls } from './check-s048-source-binding.mjs'")
hook = "  const sourceBindingControls = trace.case_id === 'S049-REGRESSION-S048'\n    ? await runS048SourceBindingControls(root)\n    : null"
check = check.replace('  let s048SourceBinding', '  let s048SourceBinding\n' + hook, 1)
check = check.replace('...(s048SourceBinding ? { s048_source_binding: s048SourceBinding.identity } : {}),', '...(s048SourceBinding ? { s048_source_binding: s048SourceBinding.identity } : {}),\n      ...(sourceBindingControls ? { s048_source_binding_controls: sourceBindingControls } : {}),')
check = check.replace('? s048SourceBinding.source_refs', "? [...new Map([...s048SourceBinding.source_refs, ...sourceBindingControls.source_refs].map(ref => [JSON.stringify([ref.path, ref.sha256]), ref])).values()]")
check = check.replace('    if (error.observations) row.observations = error.observations', '    if (error.observations) row.observations = error.observations\n    if (error.sourceRefs) row.source_refs = error.sourceRefs')
(maintained / 'check.mjs').write_text(check)
(out / 'check-hooked.mjs').write_text(check)
(out / 'check-unhooked.mjs').write_text(check.replace(hook, '  const sourceBindingControls = null', 1).replace("[...new Map([...s048SourceBinding.source_refs, ...sourceBindingControls.source_refs].map(ref => [JSON.stringify([ref.path, ref.sha256]), ref])).values()]", 's048SourceBinding.source_refs', 1))
(out / 'routing-change.json').write_text(json.dumps({'healthy_tree': str(healthy.relative_to(root)), 'maintained_folder': str(folder), 'hook': hook, 'source_variants': {'normal': 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc', 'unregistered_newline': '152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb'}, 'frozen_cases_unchanged': True}, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({'healthy_tree': str(healthy.relative_to(root)), 'files': sum(path.is_file() for path in healthy.rglob('*') if 'node_modules' not in path.parts), 'routing': 'S049-REGRESSION-S048/default→runS048SourceBindingControls→真实S048子入口'}, ensure_ascii=False))
