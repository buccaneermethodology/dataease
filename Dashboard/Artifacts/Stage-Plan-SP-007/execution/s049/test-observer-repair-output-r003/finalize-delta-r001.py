from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import hashlib, importlib.util, json
root=Path.cwd()
base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
out=base/'test-observer-repair-output-r003'
def read(path):return json.loads(path.read_text())
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def bound(path):return {'path':str(path.relative_to(root)),'sha256':sha(path),'bytes':path.stat().st_size}
def save(name,value):
 p=out/name
 if p.exists():raise RuntimeError('FINAL_ARTIFACT_ALREADY_EXISTS:'+name)
 p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
manifest=read(out/'replay-manifest-r001.json')
files={row['path']:row for row in manifest['files']}
control=read(out/'form-controls-r001/results.json')
assert control['all_expected'] and len(control['rows'])==5
forms={row['label']:row for row in control['rows']}
reports={label:read(out/'form-controls-r001'/(label+'.stdout')) for label in forms}
normal_dev=reports['baseline-dev'];normal_query=reports['baseline-query']
assert normal_dev['passed']==normal_dev['executed']==5 and normal_dev['overall_verdict']=='pass'
assert normal_query['passed']==normal_query['executed']==8 and normal_query['overall_verdict']=='pass'
assert normal_dev['source_constraints']['state']=='pending_independent_source_review'
assert len(normal_dev['source_constraints']['items'])==5
for item in normal_dev['source_constraints']['items']:
 assert item['expected'] is False and 'actual' not in item
 assert item['source_constraint_status']=='pending_independent_source_review'
 assert item['review_owner'] and item['review_checkpoints'] and item['authority_refs']
assert normal_dev['test_source_fingerprint']==normal_query['test_source_fingerprint']
node_modules=Path(read(out/'independent-unpack-r001.json')['tree'])
version_checks=[]
for label,report in reports.items():
 assert report['execution_errors']==0 and not report['source_drift']
 assert report['test_source_fingerprint']==normal_dev['test_source_fingerprint']
 overrides={}
 if 'applied_patch' in forms[label]:
  name='core/core-frontend/src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts' if label=='comment-only-dev' else 'core/core-frontend/src/views/chart/components/views/index.vue'
  overrides[name]=forms[label]['applied_patch']['source_after_sha256']
 if 'mutation' in forms[label]:
  overrides[forms[label]['mutation']['path']]=forms[label]['mutation']['source_after_sha256']
 refs=[*report['test_source_refs'],*[ref for row in report['results'] for ref in row.get('source_refs',[])]]
 for ref in refs:
  expected=overrides.get(ref['path'])
  if expected is None:
   expected=files.get(ref['path'],{}).get('sha256')
  if expected is None:
   dependency=node_modules/ref['path']
   assert '/node_modules/' in ref['path'] and dependency.is_file(),ref['path']
   expected=sha(dependency)
  assert ref['sha256']==expected,(label,ref['path'])
 version_checks.append({'label':label,'run_id':report['run_id'],'test_source_fingerprint':report['test_source_fingerprint'],
  'read_refs':len(refs),'all_bound_refs_matched':True,'explicit_production_control_overrides':overrides,
  'stdout':bound(out/'form-controls-r001'/(label+'.stdout'))})
for label in ['baseline-query','layout-only-query']:
 row=next(row for row in reports[label]['results'] if row['id'].endswith('metadata-mismatch'))
 valid=row['observations']['metadata_identity_controls']['valid']
 invalid=row['observations']['metadata_identity_controls']['invalid']
 assert valid['metadata_get_count']>0 and valid['actual_ready_count']>0
 assert invalid['metadata_get_count']==invalid['actual_prepare_count']==invalid['actual_ready_count']==0
 assert valid['result']['reason']==invalid['result']['reason']=='paste_response_invalid'
mutant=reports['identity-guard-omitted']['results'][0]
assert forms['identity-guard-omitted']['exit']==1 and mutant['behavior_verdict']=='fail'
assert mutant['observations']['metadata_identity_controls']['invalid']['metadata_get_count']>0
assert any(row['predicate']=='response_identity_before_metadata_check' for row in mutant['violations'])

p=base/'input-rebaseline-output-r001/materialize-r005.py'
spec=importlib.util.spec_from_file_location('frozen_delta_report',p);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
data,parent=module.read_package(base/'cases-r005.json');registry=module.materialize(data,parent);module.validate(data,parent,registry)
old=read(base/'test-observer-repair-output-r002/full-733-r001/stdout')
old_by_id={row['id']:row for row in old['results']}
assert len(old_by_id)==733
current_rows={row['id']:row for report in [normal_dev,normal_query] for row in report['results']}
assert len(current_rows)==13
affected={trace['id'] for trace in registry['traces'] if trace['case_id']=='S049-CAPABILITY-DEV-PERMISSION' or trace['id']=='S049-CAPABILITY-QUERY-ADAPTER/metadata-mismatch'}
assert len(affected)==6
query_extra=set(current_rows)-affected
assert len(query_extra)==7
mapping=[]
for trace in registry['traces']:
 old_row=old_by_id[trace['id']]
 assert old_row['fixture_id']==trace['fixture_id'] and old_row['fixture_sha256']==trace['fixture_sha256']
 assert old_row['argv']==trace['argv']
 if trace['id'] in affected:
  row=current_rows[trace['id']]
  assert row['fixture_id']==trace['fixture_id'] and row['fixture_sha256']==trace['fixture_sha256'] and row['argv']==trace['argv']
  label='baseline-dev' if trace['case_id']=='S049-CAPABILITY-DEV-PERMISSION' else 'baseline-query'
  primary={'kind':'current_six_trace_delta','archive_sha256':manifest['archive']['sha256'],
    'run_id':row['run_id'],'test_source_fingerprint':row['test_source_fingerprint'],
    'evidence_path':str((out/'form-controls-r001'/(label+'.stdout')).relative_to(root))}
 else:
  primary={'kind':'reused_base_runtime_evidence','archive_sha256':'d41e93d263bb366d784c962c27a6fbd4c8a0573b083f6edbc94eabaf31782214',
   'run_id':old_row['run_id'],'test_source_fingerprint':old_row['test_source_fingerprint'],
   'evidence_path':'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r002/full-733-r001/stdout'}
 item={'id':trace['id'],'case_id':trace['case_id'],'fixture_id':trace['fixture_id'],'fixture_sha256':trace['fixture_sha256'],
  'argv':trace['argv'],'primary_runtime_evidence':primary}
 if trace['id'] in query_extra:
  row=current_rows[trace['id']]
  item['supplementary_current_query_matrix_evidence']={'archive_sha256':manifest['archive']['sha256'],
   'run_id':row['run_id'],'test_source_fingerprint':row['test_source_fingerprint'],
   'evidence_path':str((out/'form-controls-r001/baseline-query.stdout').relative_to(root))}
 mapping.append(item)
assert Counter(row['primary_runtime_evidence']['kind'] for row in mapping)=={'current_six_trace_delta':6,'reused_base_runtime_evidence':727}
coverage={'schema_version':'s049_source_form_delta_replay_map_v1','original_denominators':{'case':89,'trace':733,'slot':147,'fixture':51},
 'composition':'6条当前修正证据与727条d41e93原证据按ID关联，7条query新重放为额外矩阵见证；没有新的完整733 run或跨版本累加总通过率。',
 'base_full_run_id':old['run_id'],'base_source_fingerprint':old['test_source_fingerprint'],
 'current_normal_unique_trace_count':13,'directly_affected_trace_count':6,'reused_base_trace_count':727,'overlap_supplementary_query_count':7,
 'trace_map':mapping,'case_map':[{'id':case['id'],'trace_ids':case['trace_ids']} for case in registry['cases']],
 'slot_map':[{'id':slot['id'],'trace_ids':slot['trace_ids'],'evidence_kind':'d41e93_base_runtime'} for slot in registry['resource_slots']],
 'fixture_ids':sorted(registry['materialized_fixtures']),'mixed_run_claim':False}
save('delta-replay-map-r001.json',coverage)
source_checks={}
baseline=read(out/'baseline-bindings.json')
for key in ['source_files','source28','frozen_refs']:
 drift=[]
 for ref in baseline[key]:
  path=root/ref['path'];actual=sha(path) if path.is_file() else None
  if actual!=ref['sha256']:drift.append(ref['path'])
 source_checks[key]={'count':len(baseline[key]),'all_matched':not drift,'drift':drift}
assert all(row['all_matched'] for row in source_checks.values())
assert all(sha(root/ref['path'])==ref['sha256'] for ref in manifest['files'])
save('final-source-readback-r001.json',{'captured_at':datetime.now(timezone.utc).isoformat(),'readback':source_checks,'workspace_2545_all_matched':True})
source_predicates=[row for trace in normal_dev['results'] for row in trace['predicate_results'] if row['predicate']=='deferred_modules_wired']
metadata_controls={label:next(row for row in report['results'] if row['id'].endswith('metadata-mismatch'))['observations']['metadata_identity_controls']
 for label,report in reports.items() if label in ['baseline-query','layout-only-query','identity-guard-omitted']}
save('finding-dispositions.json',{'schema_version':'s049_source_form_finding_dispositions_v1','findings':[{
 'id':'S049-OD2-F01','status':'repair_candidate_waiting_independent_delta','affected_trace_ids':sorted(affected),
 'source_constraint_role':{'original_expected':False,'predicate':'deferred_modules_wired','original_case_id':'S049-CAPABILITY-DEV-PERMISSION',
  'node_state':'pending_independent_source_review','runtime_scope':'runtime_behavior_and_runtime_policy','items':source_predicates,
  'meaning':'旧SHA/源码形式脱离接线判定，实际模块/分派/请求只贡献Node事实。原约束由S049生产准入/最终独立source-diff接线检查及S053完整对账承担，生产改动后重绑定。'},
 'identity_order':{'formal_path':'observeMetadataIdentity经真实query/prepare/ready及metadata getter，getter计数只覆盖run窗口，冻结后再诊断',
  'actual_controls':metadata_controls,'harness_diagnostic_reads_count_as_production':False},
 'source_form_controls':{'comment_only_exit':forms['comment-only-dev']['exit'],'layout_only_exit':forms['layout-only-query']['exit'],
  'real_guard_omission_exit':forms['identity-guard-omitted']['exit'],'production_workspace_writes':0},
 'gate_and_callback_controls_ref':'gate-callback-controls-r002.json','reuse_analysis_ref':'reuse-analysis-r001.json',
 'remaining':'五项源约束仍待相应独立检查，原未来item/report/type/recovery/legacy/slider等义务沿d41e93原记录保留。'}],
 'claim_ceiling':'六条测试修正候选，原约束与原分母保持，生产准入及Goal裁定由root处理'})
summary={'schema_version':'s049_source_form_delta_results_v1','archive':manifest['archive'],
 'current_test_source_fingerprint':normal_dev['test_source_fingerprint'],
 'original_denominators':coverage['original_denominators'],'directly_affected_trace_ids':sorted(affected),
 'normal_current_delta':{'dev5':{'run_id':normal_dev['run_id'],'executed':5,'runtime_verdict':normal_dev['overall_verdict'],
   'exit':forms['baseline-dev']['exit'],'source_constraint_state':normal_dev['source_constraints']['state']},
  'query8':{'run_id':normal_query['run_id'],'executed':8,'runtime_verdict':normal_query['overall_verdict'],'exit':forms['baseline-query']['exit']},
  'unique_traces':13,'directly_affected':6,'supplementary_query_witnesses':7},
 'run_source_version_checks':version_checks,'source_constraint_state':normal_dev['source_constraints'],
 'runtime_gate_scope':'runtime_behavior_and_runtime_policy','source_constraint_completion_claim':False,'goal_completion_claim':False,
 'source_form_controls':control,'gate_and_callback_controls':read(out/'gate-callback-controls-r002.json'),
 'reuse':{'analysis_ref':'reuse-analysis-r001.json','delta_map_ref':'delta-replay-map-r001.json','base_archive_sha256':'d41e93d263bb366d784c962c27a6fbd4c8a0573b083f6edbc94eabaf31782214',
  'base_full_run_id':old['run_id'],'base_source_fingerprint':old['test_source_fingerprint'],'base_driver_classification':dict(Counter(row['behavior_verdict'] for row in old['results'])),
  'eligible_reused_traces':727,'new_full733_run':False,'new_full54_run':False,
  'c2_original_limits_evidence_ref':'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r002/c2-original-limits-r001/command.json',
  'old52_ref':'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r002/legacy52-reuse-r001.json'},
 'source_preservation':source_checks,'candidate_ref':'candidate-files.json','finding_dispositions_ref':'finding-dispositions.json',
 'historical_attempts':{'gate_callback_r001':{'exit':1,'error':'控制脚本对Vue代理使用structuredClone引发DataCloneError，发生于控制结果投影。改为JSON安全投影后r002重跑通过。',
   'stderr':bound(out/'gate-callback-controls-r001.stderr'),'source_changes_for_recovery':0},
  'preliminary_workspace_runs':{'paths':['dev-r001','query-r001'],'test_source_fingerprint':'49463e8f49e17c07eb48e1a71e197070eed1a2251019fc987be06d68fd4bf02f',
   'role':'早期定向原件，最终候选的正式Delta使用form-controls-r001下c7ed7d2f版本，各自版本保留。'}},
 'evidence_refs':[bound(out/name) for name in ['baseline-bindings.json','candidate-files.json','finding-dispositions.json','stable-source-bindings-r001.json',
  'form-controls-r001/results.json','gate-callback-controls-r002.json','reuse-analysis-r001.json','delta-replay-map-r001.json','final-source-readback-r001.json']],
 'claim_ceiling':'最小六条source形式映射修正候选与分版本Delta，待独立复核及root有界准入，原CR/QAC/S049/Goal状态保持'}
save('results.json',summary)
print(json.dumps({'candidate_archive_sha256':manifest['archive']['sha256'],'current_fingerprint':normal_dev['test_source_fingerprint'],
 'normal_delta_unique':13,'direct_affected':6,'reused_base':727,'supplementary_overlap':7,
 'form_controls':len(forms),'all_version_refs_match':True,'source_checks':source_checks},ensure_ascii=False))
