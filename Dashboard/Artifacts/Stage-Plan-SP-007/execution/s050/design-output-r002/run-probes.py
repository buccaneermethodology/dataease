import datetime
import hashlib
import json
import subprocess
import time
import sys
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'design-output-r002'
relative = str(out.relative_to(root))
subprocess.run([sys.executable, str(out / 'build-sfc-probe.py')], cwd=root, check=True)
source_names = ['core/core-frontend/src/custom-component/v-query/Select.vue', 'core/core-frontend/src/custom-component/filter-copy/query-single-select-observation-async.ts', 'core/core-frontend/tests/filter-copy-query-observation-component/check.mjs', 'core/core-frontend/tests/quality/harness-scope.mjs']
def source_records():
    return [{'path': name, 'serialization': 'raw_bytes', 'sha256': hashlib.sha256((root / name).read_bytes()).hexdigest()} for name in source_names]
source_before = source_records()
commands = [
    ('functions', ['node', relative + '/probe-functions.mjs'], 1, '"failed":16'),
    ('integration', ['node', relative + '/probe-integration.mjs'], 1, 'carrier-special-key-lost-through-real-session'),
    ('compatibility', ['node', relative + '/probe-compatibility.mjs'], 0, '"pass":55'),
    ('sfc-healthy', ['node', relative + '/probe-sfc.mjs'], 0, '"result":"PASS"'),
    ('model-mutant', ['node', relative + '/probe-sfc.mjs', '--mutate-model'], 1, 'MODEL_LITERAL_ORACLE'),
    ('sfc-mutant', ['node', relative + '/probe-sfc.mjs', '--mutate-component'], 1, 'SFC_LITERAL_ORACLE')
]
for kind in ['no-default', 'optional-filter-absent', 'display-format-absent', 'upstream-success', 'upstream-failure']:
    commands.append((kind, ['node', relative + '/probe-sfc.mjs', '--kind=' + kind], 0, '"result":"PASS"'))
for flag in ['isConfig', 'multiple', 'displayFormat', 'isMobileDataV', 'optionValueSource', 'isFromRemote', 'disabledFirstItem', 'required', 'optionFilter', 'defaultValueFirstItem', 'fieldId', 'waitingForUnmount']:
    commands.append(('legacy-' + flag, ['node', relative + '/probe-sfc.mjs', '--kind=unsupported-' + flag], 0, '"result":"PASS"'))
results = []
for name, argv, expected_exit, marker in commands:
    started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    started = time.monotonic()
    child = subprocess.run(argv, cwd=root, capture_output=True, text=True, timeout=30)
    elapsed = time.monotonic() - started
    for stream, value in [('stdout', child.stdout), ('stderr', child.stderr)]:
        (out / (name + '.' + stream)).write_text(value)
    output = child.stdout + child.stderr
    execution_errors = [value for value in ['UNKNOWN_MOCK_IMPORT', 'ENOENT', 'ERR_MODULE_NOT_FOUND', 'Error: Build failed', 'SyntaxError', 'ReferenceError', 'TypeError:', 'Component is missing template or render function'] if value in child.stderr]
    cleanup = None
    for line in output.splitlines():
        if line.startswith('{"harness_cleanup"'):
            cleanup = json.loads(line)['harness_cleanup']
    is_sfc = '/probe-sfc.mjs' in argv[1]
    cleanup_ok = not is_sfc or (cleanup is not None and cleanup['descriptors_restored'] and cleanup['temp_removed'] and not cleanup['cleanup_errors'])
    passed = child.returncode == expected_exit and marker in output and not execution_errors and cleanup_ok
    row = {'id': name, 'argv': argv, 'cwd': str(root), 'started_at': started_at, 'elapsed_seconds': elapsed, 'exit': child.returncode, 'expected_exit': expected_exit, 'expected_marker': marker, 'execution_verdict': 'error' if execution_errors else 'ok', 'execution_errors': execution_errors, 'target_observed': passed, 'stdout': name + '.stdout', 'stderr': name + '.stderr', 'cleanup': cleanup}
    results.append(row)
    print(json.dumps({'id': name, 'exit': child.returncode, 'target_observed': passed}, ensure_ascii=False), flush=True)
assert source_before == source_records(), 'SOURCE_DRIFT_DURING_PROBES'
index = {'schema_version': 'de_quality_s050_design_repair_probe_v2', 'executed_sources': source_before, 'scripts': [{'path': path.name, 'serialization': 'raw_bytes', 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()} for path in [out / 'probe-functions.mjs', out / 'probe-integration.mjs', out / 'probe-compatibility.mjs', out / 'probe-sfc.mjs']], 'case_ref': {'path': 'cases-r002.json', 'serialization': 'raw_bytes', 'sha256': hashlib.sha256((session / 'cases-r002.json').read_bytes()).hexdigest()}, 'runs': results, 'scope': 'F01/F02/F03与F05真实最小probe、原函数/集成/共享轨迹及两单侧控制；正式全60轨迹及长回归按后续实施准入', 'all_targets_observed': all(row['target_observed'] for row in results)}
(out / 'probe-index-r002.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n')
if not index['all_targets_observed']:
    raise SystemExit(1)
