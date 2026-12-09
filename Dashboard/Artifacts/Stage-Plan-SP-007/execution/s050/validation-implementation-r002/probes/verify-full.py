from pathlib import Path
import json,hashlib,importlib.util,collections,sys
sys.dont_write_bytecode=True
out=Path(__file__).resolve().parent;repo=out.parents[6];base=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';run=base/'normal-default57-r003';sha=lambda b:hashlib.sha256(b).hexdigest()
readback=json.loads((run/'root-readback-r001.json').read_text());report=json.loads((run/'logs/results.json').read_text());assert readback['process_exit']==0
inv=json.loads((repo/'core/core-frontend/tests/quality/inventory-r001.json').read_text());entries=inv['entries']+[r for k in ['extensions_r001','extensions_r002','extensions_r003'] for ext in inv[k] for r in ext['entries']];expected=[r for r in entries[:56] if r['group'] in ['unit','component','types']]+inv['maintenance_entries']+[r for r in entries[56:] if r['group'] in ['unit','component','types']]
assert len(expected)==report['selected']==report['passed']==len(report['results'])==57
for e,r in zip(expected,report['results']):
 assert (e['path'],e['group'],e['entry_command'])==(r['path'],r['group'],r['argv'])
 assert r['execution_limits']==e.get('execution_limits',{'timeout_ms':120000,'max_buffer_bytes':16777216})
 assert r['exit']==0 and r['error'] is None and r['signal'] is None
logs=[]
for p in sorted((run/'logs').iterdir()):
 if p.is_file():logs.append({'path':str(p.relative_to(repo)),'sha256':sha(p.read_bytes()),'bytes':p.stat().st_size})
assert len(logs)==115
s049path=run/'logs/54-tests_quality_s049-paste-reliability_check.mjs.stdout';s049=json.loads(s049path.read_text());assert s049['selected']==s049['executed']==s049['passed']==len(s049['results'])==733
assert all(s049[k]==0 for k in ['business_red','execution_errors','policy_unobserved','policy_failures']) and s049['source_drift']==[] and s049['overall_verdict']=='pass'
materializer=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/input-rebaseline-output-r001/materialize-r005.py';spec=importlib.util.spec_from_file_location('independent_materializer_r005',materializer);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);data,parent=mod.read_package(materializer.parent.parent/'cases-r005.json');registry=mod.materialize(data,parent);summary=mod.validate(data,parent,registry)
assert len(registry['traces'])==733 and len(registry['cases'])==89 and len(registry['materialized_fixtures'])==51
keys=['id','case_id','fixture_id','fixture_sha256','argv'];assert [{k:r[k] for k in keys} for r in registry['traces']]==[{k:r[k] for k in keys} for r in s049['results']]
assert all(r['contract_verdict']=='valid' and r['execution_verdict']=='ok' and r['behavior_verdict']=='pass' for r in s049['results'])
refs={}
for r in s049['test_source_refs']+[ref for row in s049['results'] for ref in row.get('source_refs',[])]:
 assert not Path(r['path']).is_absolute() and '..'not in Path(r['path']).parts
 assert sha((repo/r['path']).read_bytes())==r['sha256'];refs[(r['path'],r['sha256'])]=r
assert len(refs)==s049['source_read_set_count']
for item in s049['policy_coverage']['entries']:
 assert item['status']=='pass'
 for witness in item.get('witnesses',[]):
  assert witness['trace_id'] in {r['id'] for r in s049['results']}
  assert witness['run_id']==next(r['run_id'] for r in s049['results'] if r['id']==witness['trace_id'])
assert not s049['policy_coverage']['unobserved'] and not s049['policy_coverage']['failures']
row=next(r for r in s049['results'] if r['id']=='S049-REGRESSION-S048/default');controls=row['observations']['s048_source_binding_controls'];assert controls['executed']==controls['passed']==controls['expected_count']==23
binding=row['observations']['s048_source_binding'];assert binding['parent_source']['sha256'].startswith('77f257') and binding['executed_source']['sha256'].startswith('e15344') and binding['exact_one_line']
assert row['observations']['original_184_subtrace_count']==184 and len(row['observations']['report']['results'])==39
for f in json.loads((base/'unified-candidate-r003/manifest.json').read_text())['files']:assert sha((repo/f['path']).read_bytes())==f['sha256']
# Every root output binding, earlier failure, and present candidate remains preserved.
for ref in readback.get('outputs',[]):assert sha((repo/ref['path']).read_bytes())==ref['sha256']
prior=[]
for version in ['r001','r002']:
 p=base/('normal-default57-'+version)/'root-readback-r001.json';d=json.loads(p.read_text());prior.append({'path':str(p.relative_to(repo)),'sha256':sha(p.read_bytes()),'selected':d['selected'],'passed':d['passed'],'process_exit':d['process_exit'],'S049':d['S049']})
summary={'full57':{'selected':57,'passed':57,'process_exit':0,'order_argv_limits_match':True},'S049':{k:s049[k] for k in ['selected','executed','passed','business_red','execution_errors','policy_unobserved','policy_failures','source_read_set_count','source_drift','overall_verdict']},'actual_733_identity_matches_frozen_materializer':True,'runtime_policy_entries':len(s049['policy_coverage']['entries']),'runtime_policy_all_pass_with_bound_witnesses':True,'source_constraints_preserved':{'state':s049['source_constraints']['state'],'count':len(s049['source_constraints']['items']),'not_runtime_permission_acceptance':True},'default_23_controls':{'executed':23,'passed':23,'binding':binding},'actual_source_refs':list(refs.values()),'prior_failures_preserved':prior,'logs':logs,'root_readback':{'path':str((run/'root-readback-r001.json').relative_to(repo)),'sha256':sha((run/'root-readback-r001.json').read_bytes())}}
(out/'full-baseline-verification.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k not in ['logs','actual_source_refs','prior_failures_preserved','default_23_controls']},ensure_ascii=False))
