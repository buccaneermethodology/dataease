from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import hashlib
import importlib.util
import json

root = Path.cwd()
base = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
out = base / 'test-observer-repair-output-r001'

def read(path):
    return json.loads(path.read_text())

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def bound(path):
    return {'path': str(path.relative_to(root)), 'sha256': sha(path), 'bytes': path.stat().st_size}

def save(name, value):
    path = out / name
    if path.exists():
        raise RuntimeError('FINAL_ARTIFACT_ALREADY_EXISTS:' + name)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

command = read(out / 'suite-default-54-r001/command.json')
suite = read(out / 'suite-default-54-r001/suite-results/results.json')
assert command['source_stable']
assert suite['selected'] == 54
assert len(suite['results']) == 54
suite_dir = out / 'suite-default-54-r001/suite-results'
raw = suite_dir / '54-tests_quality_s049-paste-reliability_check.mjs.stdout'
full = read(raw)
assert full['selected'] == full['executed'] == full['total_registry'] == 733
assert not full['source_drift']
rows = full['results']
assert len({row['id'] for row in rows}) == 733

unpack = read(out / 'independent-unpack-r001.json')
tree = Path(unpack['tree'])
p = tree / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/input-rebaseline-output-r001/materialize-r005.py'
spec = importlib.util.spec_from_file_location('frozen_r005_report', p)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
data, parent = module.read_package(p.parent.parent / 'cases-r005.json')
registry = module.materialize(data, parent)
module.validate(data, parent, registry)
assert [row['id'] for row in rows] == [trace['id'] for trace in registry['traces']]
assert full['frozen_registry_sha256'] == registry['materialized_registry_sha256']
assert full['fixtures_sha256'] == registry['materialized_fixtures_sha256']
by_id = {row['id']: row for row in rows}

def row_summary(row):
    return {
        'id': row['id'], 'case_id': row['case_id'],
        'fixture_id': row['fixture_id'], 'fixture_sha256': row['fixture_sha256'],
        'execution_verdict': row['execution_verdict'], 'behavior_verdict': row['behavior_verdict'],
        'evidence_classification': row['evidence_classification'],
        'actual_fingerprint': row.get('actual_fingerprint'),
        'expected_fingerprint': row.get('expected_fingerprint'),
        'violations': row.get('violations', []),
        'predicate_results': row.get('predicate_results', []),
        'applicable_observation_gaps': row.get('applicable_observation_gaps', []),
        'policy_obligations': row.get('policy_obligations', []),
        'error': row.get('error')
    }

def partition(ids):
    selected = [by_id[trace_id] for trace_id in ids]
    return {
        'trace_count': len(selected),
        'execution': dict(Counter(row['execution_verdict'] for row in selected)),
        'behavior': dict(Counter(row['behavior_verdict'] for row in selected)),
        'trace_ids': ids,
        'unverified_predicates': [
            {'trace_id': row['id'], 'predicate': item['predicate'],
             'gap_kind': item.get('gap_kind'), 'reason': item.get('reason'),
             'future_entry': item.get('future_entry'), 'applicability': item.get('applicability')}
            for row in selected for item in row.get('predicate_results', [])
            if item['status'] == 'not_observed'
        ]
    }

cases = [{'id': case['id'], **partition(case['trace_ids'])} for case in registry['cases']]
slots = [{'id': slot['id'], 'family': slot['family'], **partition(slot['trace_ids'])}
         for slot in registry['resource_slots']]
assert len(cases) == 89 and len(slots) == 147
fixtures = sorted({row['fixture_id'] for row in rows})
assert len(fixtures) == 51

prior_audit = read(base / 'validation-full-red-r001/resource-predicate-audit-r001.json')
prior139 = [row['id'] for row in prior_audit['rows'] if not row['credible_violations']]
assert len(prior139) == 139
prior139_readback = partition(prior139)
resource_ids = [trace['id'] for trace in registry['traces']
                if trace['case_id'].startswith('S049-RESOURCE-') or trace['case_id'] == 'S049-U02']
assert len(resource_ids) == 377
predicate_fail_without_violation = [
    {'trace_id': row['id'], 'predicate': item['predicate']}
    for row in rows for item in row.get('predicate_results', [])
    if item['status'] == 'fail' and not any(v['predicate'] == item['predicate'] for v in row.get('violations', []))
]
behavior_mismatches = [row['id'] for row in rows
                       if (row.get('violations') and row['behavior_verdict'] != 'fail' and not row.get('structural_gap'))
                       or (row['behavior_verdict'] == 'pass' and row.get('applicable_observation_gaps'))]
assert not predicate_fail_without_violation and not behavior_mismatches

bridge_entry = suite['results'][0]
bridge_raw = suite_dir / '01-tests_c2-refresh-disposal_check.mjs.stdout'
bridge = read(bridge_raw)
bridge_summary = {
    **bridge_entry, 'stdout_bytes': bridge_raw.stat().st_size,
    'trace_count': len(bridge['results']),
    'execution': dict(Counter(row['execution_verdict'] for row in bridge['results'])),
    'behavior': dict(Counter(row['behavior_verdict'] for row in bridge['results'])),
    'source_bridge_sha256': 'c1a681914932dd023e24b0845fa870d0c96220291b9f3052dd63b50bde6b3b1f'
}
assert bridge_entry['execution_limits'] == {'timeout_ms': 120000, 'max_buffer_bytes': 16777216}
assert not bridge_entry['error'] and not bridge_entry['signal']
assert bridge_summary['stdout_bytes'] < 16777216

baseline = read(out / 'baseline-bindings.json')
checks = {}
for key in ['source_files', 'source28', 'frozen_refs']:
    checked = []
    for ref in baseline[key]:
        path = root / ref['path']
        exists = path.is_file()
        actual = sha(path) if exists else None
        checked.append({**ref, 'actual_sha256': actual, 'actual_exists': exists,
                        'matched': actual == ref['sha256'] and ('exists' not in ref or exists == ref['exists'])})
    checks[key] = {'count': len(checked), 'all_matched': all(item['matched'] for item in checked),
                   'drift': [item for item in checked if not item['matched']]}
assert all(item['all_matched'] for item in checks.values())
save('final-source-readback-r001.json', {'captured_at': datetime.now(timezone.utc).isoformat(), 'readback': checks})

findings = [
    {'id': 'S049-FULL-F01', 'status': 'repair_candidate_waiting_independent_validation',
     'affected_traces': 336, 'affected_slots': 141,
     'implemented': '删除固定actual及弱正向代理，逐谓词三态、具名实际观察与资源身份释放尝试。最多两次按at_most，精确两次仍由expected_fault_slot_attempts独立断言。真实违例继续fail，适用缺证保留unknown。',
     'remaining': '真实CleanupReport/item/retry结构缺席保留production_structure_absent，私有vendor图保留observation_boundary。当前成功序列不贡献内部失败政策，由同源U02实况与报告关联。',
     'full_partition': partition([item['id'] for item in prior_audit['rows']]),
     'original139_readback': prior139_readback},
    {'id': 'S049-FULL-F02', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '按family核真实SFC/editor/DOM/SDK身份及资源和发布副作用。8类24正常/销毁/替换控制通过，picture两顺序9项及4变异负控通过。',
     'evidence': ['family-controls-r002.json', 'mechanical-controls-r001.json'],
     'remaining': '嵌套vendor引用与未来私有scope图仍有观察边界，未由零直接引用推定全部释放。'},
    {'id': 'S049-FULL-F03', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '八wrapper故障分别记录delegate已进入、原body未进入，未来cleanup item入口未知。renderer表达式外注入仅证明原API未进入。',
     'full_partition': partition([trace['id'] for trace in registry['traces']
                                  if trace['parameters'].get('slot_id') in ['wrapper/candidate-handle','wrapper/old-handle-first','wrapper/old-handle-middle','wrapper/old-handle-last']]),
     'remaining': '真实item/retireNode计划API缺席，未来沿同身份接入。'},
    {'id': 'S049-FULL-F04', 'status': 'repair_candidate_with_explicit_pending_obligations',
     'implemented': '八生命周期原事件实际清理异常及错误后登记资源尝试，22真实安全deadline边界及晚到无发布。52U01未到恢复子义务逐项unknown，实际残留违例保留。',
     'lifecycle': partition([trace['id'] for trace in registry['traces'] if trace['case_id'].startswith('S049-LIFECYCLE-')]),
     'timeouts': partition([trace['id'] for trace in registry['traces'] if trace['case_id']=='S049-CAPABILITY-TIMEOUT']),
     'u01': partition([trace['id'] for trace in registry['traces'] if trace['case_id']=='S049-U01']),
     'remaining': 'TYPE-SWITCH完整legacy模板后继renderer未挂载，为test_observer_missing，原义务保留，后续真实模板挂载入口承接。U01补偿二次故障、预算、错误分离待真实恢复路径。'},
    {'id': 'S049-FULL-F05', 'status': 'integrated_runner_candidate_waiting_independent_validation',
     'implemented': '只读集成Runner Owner紧凑JSON桥c1，本轮完整默认54真实原120s/16MiB捕获成功。',
     'current_default_capture': bridge_summary,
     'remaining': '桥业务非零及unknown按原实际结果保留，旧ENOBUFS失败原件保留。'},
    {'id': 'S049-FULL-N01', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '实际具名违例集合SHA生成指纹，冻结标签单列，expected_label_match=not_comparable。机械负控核direct fail向violations传播。'},
    {'id': 'S049-FULL-N02', 'status': 'explicit_dependency_boundary_preserved',
     'implemented': '2545当前候选字节含2必要helper，逐项SHA独立解包，仅链接显式既有node_modules。预备后端jar/classes未随包交付。'}
]
save('finding-dispositions.json', {'schema_version':'s049_observer_repair_finding_dispositions_v1',
                                 'claim_ceiling':'集中测试修正候选，独立Delta及生产准入由root处理',
                                 'findings':findings})

summary = {
    'schema_version': 's049_observer_repair_results_v1',
    'claim_ceiling': '测试观测器修正候选与真实未修生产基线，待独立Delta，CR/QAC/S049/Goal均未关闭',
    'archive': read(out/'replay-manifest-r002.json')['archive'],
    'execution_base_archive': read(out/'replay-manifest-r001.json')['archive'],
    'docs_only_overlay': read(out/'docs-overlay-verification-r001.json'),
    'execution_reuse': '完整54/733仅绑定base归档；最终包与base逐2545文件对比仅README文案不同，全部可执行源码/冻结输入/类型/Runner相同，复用base运行。',
    'denominators': {'case':89,'trace':733,'slot':147,'fixture':51,'resource_domain_trace':377,'default_entry':54},
    'run_id': full['run_id'], 'test_source_fingerprint':full['test_source_fingerprint'],
    'frozen_registry_sha256':full['frozen_registry_sha256'],'fixtures_sha256':full['fixtures_sha256'],
    'formal_default_run': command,
    'default_suite': suite,
    'current_s049_summary': {key:value for key,value in full.items() if key not in ['results','test_source_refs','policy_coverage']},
    'behavior': dict(Counter(row['behavior_verdict'] for row in rows)),
    'execution': dict(Counter(row['execution_verdict'] for row in rows)),
    'predicate_states': dict(Counter(item['status'] for row in rows for item in row.get('predicate_results',[]))),
    'observation_gap_kinds': dict(Counter(item.get('gap_kind') for row in rows for item in row.get('predicate_results',[]) if item['status']=='not_observed')),
    'policy_coverage':full['policy_coverage'],
    'cases':cases,'slots':slots,'fixture_ids':fixtures,
    'trace_results':[row_summary(row) for row in rows],
    'resource_domain':partition(resource_ids),
    'original139_partition':prior139_readback,
    'classification_consistency':{'predicate_fail_without_violation':predicate_fail_without_violation,'behavior_mismatches':behavior_mismatches},
    'source_preservation':checks,
    'current_bridge':bridge_summary,
    'local_cli_policy_example':read(out/'local-cli-policy-r001.json'),
    'historical_failed_runs':[
        {'archive_sha256':'1ed903d5f86ff5558ea3b93c6d40c0f159e00f134f7f60bed485f75ef10b6a23',
         'full733_run_id':'1486bd22-758f-49c9-91d6-d60a26ca1e54',
         'source_fingerprint':'75e7a5ef7da7c557762f6ba4c6430eee9e371223fe86fc4afe2061de5dcc36e5',
         'historical_producer_classification':{'pass':135,'business_red_labels':588,'type_structure_gap':6,'anonymous_timer_execution_gap':4},
         'independent_limit':'588全可信结论已被否定，其中139为剔除固定与弱谓词后无其它违例见证的分区，仍不能视为生产通过。旧默认54为52其它exit0，首桥ENOBUFS，第54执行733后exit2。原件保留。'},
        {'attempt':'resource-partition-r001','exit':134,'execution':'4GiB heap OOM during whole-result JSON serialization',
         'progress':read(out/'resource-partition-r001.progress.json'),'complete_result_present':False,
         'stderr':bound(out/'resource-partition-r001.stderr'),
         'meaning':'未产出完整377结果，不计377通过或分类；后改正式入口独立child隔离。'},
        {'attempt':'family-controls-r001','result':bound(out/'family-controls-r001.json'),
         'meaning':'S2 slot选择与Thin卸载后snapshot错误保留，r002已按真实slot/实例修复并24控制通过。'},
        {'attempt':'timeouts-r001','result':bound(out/'timeouts-r001/results.json'),
         'meaning':'历史evidence分类不一致原件保留，当前r002/完整54重新取实际三态与覆盖。'}
    ],
    'evidence_refs':[bound(path) for path in [raw,out/'candidate-files.json',out/'candidate-files-r002.json',out/'finding-dispositions.json',out/'baseline-bindings.json',out/'stable-source-bindings-r001.json',out/'final-source-readback-r001.json',out/'family-controls-r002.json',out/'mechanical-controls-r001.json',out/'maintenance-targeted-r001/results.json',out/'runner-maintenance-r001.stdout',out/'representative-r001/results.json',out/'timeouts-r002/results.json',out/'u02-r001/results.json',out/'u01-r001/results.json']],
    'scope_delta':'原89/733/147/51、expected、ID、oracle及生产源保持。TYPE legacy子义务与未来结构/恢复义务保留pending，无关闭或延期。'
}
save('results.json',summary)
print(json.dumps({'run_id':full['run_id'],'source':full['test_source_fingerprint'],
                  'suite_passed':suite['passed'],'suite_total':suite['selected'],
                  's049_execution':summary['execution'],'s049_behavior':summary['behavior'],
                  'execution_errors':full['execution_errors'],'source_stable':command['source_stable'],
                  'original139':prior139_readback['behavior'],'resource377':summary['resource_domain']['behavior']},ensure_ascii=False))
