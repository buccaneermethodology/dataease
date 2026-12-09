import datetime
import gzip
import hashlib
import json
import subprocess
import time
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'source-binding-output-r001'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ref(path, role=None):
    result = {'path': str(path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': sha(path), 'bytes': path.stat().st_size}
    if role:
        result['role'] = role
    return result


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


candidate_manifest = json.loads((session / 'unified-candidate-r002/manifest.json').read_text())
assert len(candidate_manifest['files']) == 22
preservation = []
for row in candidate_manifest['files']:
    source = root / row['path']
    snapshot = root / row['after_snapshot']
    assert sha(source) == row['sha256'] == sha(snapshot), row['path']
    preservation.append({'path': row['path'], 'serialization': 'raw_bytes', 'sha256': row['sha256'], 'reused_before_snapshot': row['after_snapshot'], 'current_matches': True})
card_path = session / 'source-binding-design-package-r001/card.json'
card = json.loads(card_path.read_text())
for row in card['base_context_refs']:
    assert sha(root / row['path']) == row['sha256']
read_paths = {row['path'] for row in card['base_context_refs']}
read_paths.update(row['path'] for row in candidate_manifest['files'])
read_paths.update([
    'core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs',
    'core/core-frontend/tests/quality/s049-paste-reliability/fixtures-r001.json',
    'core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs',
    'core/core-frontend/tests/quality/s048-lifecycle-save/fixtures-r001.json',
    'core/core-frontend/tests/quality/check-runner.mjs',
    'core/core-frontend/tests/quality/inventory-r001.json',
    'core/core-frontend/tests/quality/README.md',
    'core/core-frontend/tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs',
    'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/cases-r002.json'
])
review_dir = session / 'validation-implementation-r001'
read_paths.update(str((review_dir / name).relative_to(root)) for name in ['review-r001.md', 'findings-r001.json', 'case-decisions-r001.json', 'state-bindings-r001.json', 'read-manifest-r001.json'])
sources = [ref(root / name) for name in sorted(read_paths)]
for relative in ['core/core-frontend/tests/quality/s049-paste-reliability/check.mjs', 'core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs']:
    destination = out / 'before' / relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes((root / relative).read_bytes())
save(out / 'before-manifest.json', {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'unified_candidate': ref(session / 'unified-candidate-r002/manifest.json'), 'candidate_22': preservation, 'protected_sources': sources, 'before_copies': [ref(path) for path in sorted((out / 'before').rglob('*')) if path.is_file()]})

started = datetime.datetime.now(datetime.timezone.utc).isoformat()
clock = time.monotonic()
argv = ['node', str((out / 'probe-contract.mjs').relative_to(root))]
child = subprocess.run(argv, cwd=root, capture_output=True, text=True, timeout=30)
elapsed = time.monotonic() - clock
(out / 'contract.stdout').write_text(child.stdout)
(out / 'contract.stderr').write_text(child.stderr)
assert child.returncode == 0, child.stdout + child.stderr
contract = json.loads((out / 'contract-result.json').read_text())
assert contract['executed'] == contract['passed'] == 23
assert contract['cleanup']['temp_removed']
integration = json.loads((out / 'integration-result.json').read_text())
row = json.loads(gzip.decompress((out / 'actual-child-row.json.gz').read_bytes()))
assert hashlib.sha256(json.dumps(row, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest() == integration['full_row']['uncompressed_sha256']
assert integration['candidate']['source_read_set_drift'] == []
index = {'schema_version': 's050_source_binding_design_probe_index_v1', 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'cases': ref(session / 'source-binding-cases-r001.json'), 'runs': [
    {'id': 'source-binding-contract', 'argv': argv, 'cwd': str(root), 'started_at': started, 'elapsed_seconds': elapsed, 'exit': child.returncode, 'execution_verdict': 'ok', 'expected': '23/23目标正向接受和定向拒绝', 'report': ref(out / 'contract-result.json'), 'stdout': ref(out / 'contract.stdout'), 'stderr': ref(out / 'contract.stderr'), 'cleanup': contract['cleanup']},
    {'id': 'legacy-guard-and-real-child-integration', 'argv': integration['argv'], 'cwd': str(root), 'started_at': None, 'elapsed_ms': row.get('elapsed_ms'), 'timing_note': '首次宿主执行未独立捕获开始时点，保持null；elapsed_ms仅取executeTrace自己的实际计时字段', 'exit': 0, 'execution_verdict': 'ok', 'observed': {'legacy_fingerprint': 'S048_SOURCE_DRIFT', 'candidate_trace': row['id'], 'contract': row['contract_verdict'], 'execution': row['execution_verdict'], 'behavior': row['behavior_verdict'], 'case_count': 39, 'subtraces': 184, 'dependency_negative_controls': 9, 'actual_source_sha256': integration['candidate']['source_refs'][0]['sha256'], 'source_read_set_drift': []}, 'report': ref(out / 'integration-result.json'), 'full_row': ref(out / 'actual-child-row.json.gz'), 'cleanup': integration['cleanup']}
], 'executed_design_witnesses': [ref(path) for path in [out / 'probe-contract.mjs', out / 'probe-integration.mjs', out / 'prototype/check-executable.mjs', out / 'prototype/check-logical-candidate.mjs', out / 'prototype/s048-source-binding.mjs', out / 'prototype/s048-source-evolution-r001.json']], 'claim_ceiling': '自有原型身份解析/目标检查函数与真实S048子入口；正常维护路径、重放追加组和完整57/733后续实现与独立验收'}
save(out / 'probe-index.json', index)

# Search only current maintained frontend tests. Dashboard snapshots stay in their source role.
searches = ['S048_SOURCE_DRIFT|s048_regression\\.source|s048-final-count-readback', 's048-lifecycle-save/check\\.mjs', '77f257|e15344']
search_results = []
for pattern in searches:
    result = subprocess.run(['rg', '-n', '--no-ignore', pattern, 'core/core-frontend/tests', '-g', '!node_modules', '-g', '!dist'], cwd=root, text=True, capture_output=True)
    assert result.returncode in [0, 1]
    search_results.append({'argv': ['rg', '-n', '--no-ignore', pattern, 'core/core-frontend/tests', '-g', '!node_modules', '-g', '!dist'], 'exit': result.returncode, 'matches': result.stdout.splitlines()})
save(out / 'maintenance-reference-search.json', {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'searches': search_results, 'scope': '当前维护tests源码，历史Dashboard快照按引用保全，不做批量替换'})

record = json.loads((out / 'prototype/s048-source-evolution-r001.json').read_text())
validation = json.loads((review_dir / 'findings-r001.json').read_text())
validation_bindings = json.loads((review_dir / 'state-bindings-r001.json').read_text())
assert [item['id'] for item in validation['blocking']] == ['S050-V-B01']
assert len(json.loads((review_dir / 'case-decisions-r001.json').read_text())['stable_ids']) == 290
trace = {
    'schema_version': 's050_s048_source_binding_design_trace_v1',
    'session_id': 'DE-EXEC-S050',
    'review_identity': {'identity': 'DE-EXEC-S050', 'mode': 'narrow_delta', 'review_round': 3, 'max_rounds': 3, 'status': '待独立预审'},
    'card': {'path': str(card_path.relative_to(root)), 'raw_bytes_sha256': sha(card_path), 'canonical_json_sha256': hashlib.sha256(json.dumps(card, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()},
    'sources': sources,
    'before': ref(out / 'before-manifest.json'),
    'candidate_22_preserved': preservation,
    'source_evolution': record,
    'prototype_record': ref(out / 'prototype/s048-source-evolution-r001.json'),
    'prototype_helper': ref(out / 'prototype/s048-source-binding.mjs'),
    'proposed_check_diff': ref(out / 'proposed-check.patch'),
    'cases': ref(session / 'source-binding-cases-r001.json'),
    'probe_index': ref(out / 'probe-index.json'),
    'caller_search': ref(out / 'maintenance-reference-search.json'),
    'caller_matrix': [
        {'path': 'core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs', 'role': '固定c48 readback→原source77f2与39/184/label父身份', 'disposition': '原字节保护'},
        {'path': 'core/core-frontend/tests/quality/s049-paste-reliability/check.mjs', 'role': 'checkChild源断言、source_refs返回、readTestSources、run源读集核验', 'disposition': '只在原断言位置解析精确版本，返回实际ref及独立父身份，增加三份维护资产指纹'},
        {'path': 'core/core-frontend/tests/quality/create-replay.py', 'role': '复制动态实际前端文件及固定输入，源树/空复制树验证', 'disposition': '新增局部source-binding组及实际解析器短验证'},
        {'path': 'core/core-frontend/tests/quality/replay-inputs-r001.json', 'role': 'frozen inputs文件可得性', 'disposition': '追加独立组，保留原r005和S050290组'},
        {'path': 'core/core-frontend/tests/quality/run.mjs', 'role': '原53/54/57入口与错误传播', 'disposition': '原版本/身份保持，无所需源码更改'},
        {'path': 'core/core-frontend/tests/quality/check-runner.mjs', 'role': '入口身份、顺序和限额断言', 'disposition': '无SHA相等消费，原检查复验'},
        {'path': 'core/core-frontend/tests/quality/inventory-r001.json', 'role': 'S048及S049路径/argv身份', 'disposition': '原57身份保持'},
        {'path': 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs', 'role': '实际被绑定的一行获准源及39/184/九负控', 'disposition': '当前e153字节保护'},
        {'path': 'core/core-frontend/tests/quality/README.md', 'role': '维护操作入口说明', 'disposition': '追加演进识别与定向控制命令'}
    ],
    'suggested_write_scope': [
        'core/core-frontend/tests/quality/s049-paste-reliability/check.mjs',
        'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs',
        'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json',
        'core/core-frontend/tests/quality/s049-paste-reliability/check-s048-source-binding.mjs',
        'core/core-frontend/tests/quality/create-replay.py',
        'core/core-frontend/tests/quality/replay-inputs-r001.json',
        'core/core-frontend/tests/quality/README.md'
    ],
    'write_exclusions': ['生产7路径', '当前S048 e153单行源', '原290身份及fixtures/expected', '原S049 registry/r005/materializer/readback及89/733/147/51', '旧RED/报告/状态/其它Skill差异', '本设计三件及source-binding-output-r001/'],
    'original_behavior_obligations': {'S048_cases': 39, 'top_level_subtraces': 184, 'dependency_evolution_negative_controls': 9, 'inner_saved_owner_cases': 40, 'historical_red': '原QUALITY-EXTENSION规则保持', 'S050_stable_ids': 290, 'S049_cases': 89, 'S049_traces': 733, 'S049_slots': 147, 'S049_fixtures': 51, 'default_entries': 57},
    'independent_validation': {'files': [ref(review_dir / name) for name in ['review-r001.md', 'findings-r001.json', 'case-decisions-r001.json', 'state-bindings-r001.json', 'read-manifest-r001.json']], 'blocking': 'S050-V-B01', 'nonblocking_retained': 'S050-V-N01', 'full57': validation_bindings['full57'], 'S049': validation_bindings['S049'], 'source_hashes_verified_by_reviewer': validation_bindings['actual_733_current_source_hashes_verified']},
    'replay_inputs_plan': {'group_key': 's050_s048_source_binding_inputs_r001', 'schema_version': 'quality_replay_s050_s048_source_binding_v1', 'artifact': 'source-binding-output-r001/replay-additions.json', 'group_identity': '固定canonical_json SHA，组内文件按raw_bytes SHA；交付manifest绑定实际组文件', 'source_and_copy_validation': '在源树及复制后树调用实际局部解析器，原r005组及S050290组保留'},
    'truth_and_claim': '本件为精确维护身份设计和最小见证；匹配新准入后正式维护实现、完整57/733及最终状态由后续独立验证',
    'next': '交齐后停写，root派同S050第3/3轮独立窄Delta预审'
}
assert trace['card']['canonical_json_sha256'] == 'e3564c10a6b185de910b79a765cafd4126d691122c45179b5eec8ef6cb88b876'
save(session / 'source-binding-source-trace-r001.json', trace)
print(json.dumps({'source_refs': len(sources), 'candidate_preserved': 22, 'contract_cases': 23, 'integration': integration['candidate']['behavior_verdict'], 'independent_B01_bound': True}, ensure_ascii=False))
