import gzip
import hashlib
import json
import subprocess
from pathlib import Path
from datetime import datetime, timezone

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-output-r001'
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
read = lambda path: json.loads(path.read_text())
trace = read(session / 'source-binding-source-trace-r001.json')
cases = read(session / 'source-binding-cases-r001.json')
index = read(out / 'probe-index.json')
contract = read(out / 'contract-result.json')
integration = read(out / 'integration-result.json')
replay = read(out / 'replay-additions.json')
assert len(cases['cases']) == len({row['id'] for row in cases['cases']}) == 23
assert len(cases['integrations']) == 2
assert contract['executed'] == contract['passed'] == 23
assert contract['cleanup']['temp_removed']
assert contract['cases_sha256'] == sha(session / 'source-binding-cases-r001.json')
assert integration['candidate']['contract_verdict'] == 'valid'
assert integration['candidate']['execution_verdict'] == 'ok'
assert integration['candidate']['behavior_verdict'] == 'pass'
assert integration['candidate']['parent_unchanged']
assert integration['candidate']['source_read_set_drift'] == []
assert integration['frozen_registry_sha256'] == 'fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3'
assert integration['fixtures_sha256'] == '24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e'
full_bytes = gzip.decompress((out / 'actual-child-row.json.gz').read_bytes())
assert hashlib.sha256(full_bytes).hexdigest() == integration['full_row']['uncompressed_sha256']
assert sha(out / 'actual-child-row.json.gz') == integration['full_row']['compressed_sha256']
row = json.loads(full_bytes)
report = row['observations']['report']
assert len(report['results']) == 39
assert sum(len(item['observations']['subtraces']) for item in report['results']) == 184
evolution = next(item for item in report['results'] if item['id'] == 'S048-QUALITY-EXTENSION')['observations']['subtraces']
evolution = next(item for item in evolution if item['label'] == 'dependency-evolution-positive-and-negative')
assert len(evolution['trials']) == 9
assert all(item['exit'] != 0 and ('EVOLUTION_' in item['stderr'] or 'ENOENT' in item['stderr']) for item in evolution['trials'])
assert evolution['normal']['exit'] == 0 and evolution['normal']['case_count'] == 40
assert evolution['historical_red_mapping_rejected']
assert not row['violations']
assert row['observations']['exit'] == 0
for source in trace['sources']:
    assert sha(root / source['path']) == source['sha256'], source['path']
for item in trace['candidate_22_preserved']:
    assert sha(root / item['path']) == item['sha256'] == sha(root / item['reused_before_snapshot'])
for key in ['before', 'prototype_record', 'prototype_helper', 'proposed_check_diff', 'cases', 'probe_index', 'caller_search']:
    binding = trace[key]
    assert sha(root / binding['path']) == binding['sha256']
for witness in index['executed_design_witnesses']:
    assert sha(root / witness['path']) == witness['sha256']
for source in integration['candidate']['source_refs'] + integration['candidate']['actual_variant_refs']:
    assert sha(root / source['path']) == source['sha256']
original = read(session / 'cases-r002.json')
original_ids = [item['id'] for key in ['cases','compatibility_cases','tool_cases','integration_cases','async_traces','controls'] for item in original[key]]
assert len(original_ids) == len(set(original_ids)) == 290
assert sha(session / 'cases-r002.json') == cases['original_case_package']['sha256'] == '5dcf5db8ee08424457915a406f3f93885ff68c850c2a8441104f8340a722bcd8'
assert len(replay['group']['files']) == 13
encoded = json.dumps(replay['group'], ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
assert hashlib.sha256(encoded).hexdigest() == replay['group_digest']['sha256']
future_path = 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json'
for source in replay['group']['files']:
    actual = out / 'prototype/s048-source-evolution-r001.json' if source['path'] == future_path else root / source['path']
    assert sha(actual) == source['sha256']
for name in ['source-binding-design-r001.md', 'source-binding-cases-r001.json', 'source-binding-source-trace-r001.json']:
    for number, line in enumerate((session / name).read_text().splitlines(), 1):
        assert line == line.rstrip(), (name, number)
assert not list(out.glob('.binding-*'))
checks = [
    ['python3', '.codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py', 'validate', str((session / 'source-binding-design-package-r001/card.json').relative_to(root)), '--repo', '.', '--expected-card-sha256', 'e3564c10a6b185de910b79a765cafd4126d691122c45179b5eec8ef6cb88b876'],
    ['python3', '.codex/skills/sge-governed-checkpoints/scripts/workflow_entry.py', 'check', '--repo', str(root), '--bundle', str((session / 'source-binding-design-package-r001').relative_to(root))],
    ['git', 'diff', '--check', '--', str((session / 'source-binding-design-r001.md').relative_to(root)), str((session / 'source-binding-cases-r001.json').relative_to(root)), str((session / 'source-binding-source-trace-r001.json').relative_to(root))]
]
check_results = []
for argv in checks:
    child = subprocess.run(argv, cwd=root, capture_output=True, text=True)
    assert child.returncode == 0, child.stdout + child.stderr
    check_results.append({'argv': argv, 'exit': child.returncode, 'stdout': child.stdout, 'stderr': child.stderr})
result = {'at': datetime.now(timezone.utc).isoformat(), 'result': 'source_binding_design_delivery_self_check_pass', 'sources_verified': len(trace['sources']), 'candidate_files_preserved': 22, 'original_case_ids_preserved': 290, 'maintenance_contract_cases': 23, 'actual_target_trace': {'case_count': 39, 'top_level_subtraces': 184, 'dependency_negative_controls': 9, 'behavior': 'pass', 'source_read_set_drift': []}, 'third_review': '待同一S050第3/3轮独立窄Delta预审', 'temporary_directories_remaining': 0, 'checks': check_results, 'next': '交齐后停写，root匹配后续预审与准入'}
(out / 'delivery-check.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
files = [session / name for name in ['source-binding-design-r001.md', 'source-binding-cases-r001.json', 'source-binding-source-trace-r001.json']] + [path for path in out.rglob('*') if path.is_file() and path.name != 'delivery-manifest.json']
manifest = {'at': result['at'], 'card': trace['card'], 'files': [{'path': str(path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': sha(path), 'bytes': path.stat().st_size} for path in sorted(files)], 'frozen_write_exclusions': ['三件source-binding设计产物','source-binding-output-r001/','原22候选/290/registry/fixtures/业务oracle/状态'], 'status': '设计交付停写，独立预审待执行'}
(out / 'delivery-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({'result': result['result'], 'sources': len(trace['sources']), 'candidate22_preserved': True, 'case290_preserved': True, 'maintenance23_passed': True, 'actual39_184_9_passed': True, 'delivery_files': len(files)}, ensure_ascii=False))
