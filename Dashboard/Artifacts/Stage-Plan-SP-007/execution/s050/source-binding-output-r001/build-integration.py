import difflib
from pathlib import Path

root = Path.cwd()
out = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-output-r001'
source_path = root / 'core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'
source = source_path.read_text()
old_block = """      assert.equal(
        sha(await readFile(path.join(root, registry.s048_regression.source.path))),
        registry.s048_regression.source.sha256,
        'S048_SOURCE_DRIFT'
      )"""
assert source.count(old_block) == 1
candidate = source.replace("import assert from 'node:assert/strict'", "import assert from 'node:assert/strict'\nimport { resolveS048SourceBinding } from './s048-source-binding.mjs'", 1)
candidate = candidate.replace('const checkChild = async (trace, registry) => {', 'const checkChild = async (trace, registry) => {\n  let s048SourceBinding', 1)
candidate = candidate.replace(old_block, '      s048SourceBinding = await resolveS048SourceBinding(root, registry.s048_regression)')
assert candidate.count('? [registry.s048_regression.source, registry.s048_regression.readback]') == 1
candidate = candidate.replace('? [registry.s048_regression.source, registry.s048_regression.readback]', '? s048SourceBinding.source_refs')
candidate = candidate.replace('      ...observedChecks,\n      child_argv:', '      ...observedChecks,\n      ...(s048SourceBinding ? { s048_source_binding: s048SourceBinding.identity } : {}),\n      child_argv:', 1)
candidate = candidate.replace("    'registry.mjs',", "    'registry.mjs',\n    's048-source-binding.mjs',\n    's048-source-evolution-r001.json',\n    'check-s048-source-binding.mjs',", 1)
(out / 'prototype/check-logical-candidate.mjs').write_text(candidate)
patch = ''.join(difflib.unified_diff(source.splitlines(True), candidate.splitlines(True), fromfile='before/core/core-frontend/tests/quality/s049-paste-reliability/check.mjs', tofile='candidate/core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'))
(out / 'proposed-check.patch').write_text(patch)
# The prototype keeps production-relative imports external to preserve their actual module URLs.
import re

def static_import(match):
    original = match.group(1)
    destination = out / 'prototype/s048-source-binding.mjs' if original == './s048-source-binding.mjs' else source_path.parent / original
    return 'from ' + repr(destination.resolve().as_uri())

executable = re.sub(r"from '([.][^']+)'", static_import, candidate)
executable = re.sub(r"import\('([.][^']+)'\)", lambda match: "import(" + repr((source_path.parent / match.group(1)).resolve().as_uri()) + ")", executable)
(out / 'prototype/check-executable.mjs').write_text(executable)
print('logical candidate and exact isolated executable prepared')
