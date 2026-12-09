from pathlib import Path
from datetime import datetime, timezone
import subprocess,json,hashlib
root=Path.cwd()
out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r003'
tree=Path(json.loads((out/'control-tree-bindings-r001.json').read_text())['tree'])
front=tree/'core/core-frontend'
logs=out/'form-controls-r001'
logs.mkdir(exist_ok=False)
rows=[]
def run(label,selector,expected_exit):
 argv=['node','tests/quality/s049-paste-reliability/check.mjs',*selector]
 started=datetime.now(timezone.utc).isoformat()
 child=subprocess.run(argv,cwd=front,capture_output=True)
 (logs/(label+'.stdout')).write_bytes(child.stdout)
 (logs/(label+'.stderr')).write_bytes(child.stderr)
 report=json.loads(child.stdout)
 row={'label':label,'argv':argv,'started_at':started,'finished_at':datetime.now(timezone.utc).isoformat(),
  'exit':child.returncode,'expected_exit':expected_exit,'run_id':report['run_id'],'test_source_fingerprint':report['test_source_fingerprint'],
  'runtime_verdict':report['overall_verdict'],'evidence_scope':report['evidence_scope'],
  'source_constraint_state':report['source_constraints']['state'],'source_constraint_count':len(report['source_constraints']['items']),
  'source_drift':report['source_drift'],'execution_errors':report['execution_errors'],
  'rows':[{'id':x['id'],'behavior':x['behavior_verdict'],'violations':x['violations'],
    'dispatch':x['observations'].get('actual_dispatch_count'),'metadata_controls':x['observations'].get('metadata_identity_controls'),
    'predicate_results':x['predicate_results'],'source_refs':x['source_refs']} for x in report['results']]}
 rows.append(row)
 (logs/'progress.json').write_text(json.dumps({'executed':len(rows),'last':label}))
 assert child.returncode==expected_exit,(label,child.returncode,row)
 assert report['execution_errors']==0 and not report['source_drift']
 return row
run('baseline-dev',['--case','S049-CAPABILITY-DEV-PERMISSION'],0)
run('baseline-query',['--case','S049-CAPABILITY-QUERY-ADAPTER'],0)
hook=tree/'core/core-frontend/src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts'
original_hook=hook.read_bytes()
patch=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-observer-delta-r002/comment-only-control.patch'
patched=subprocess.run(['patch','--batch','--forward','-p0','-i',str(patch)],cwd=tree,capture_output=True)
(logs/'comment-patch.stdout').write_bytes(patched.stdout)
assert patched.returncode==0,patched.stderr
comment=run('comment-only-dev',['--case','S049-CAPABILITY-DEV-PERMISSION'],0)
assert [x['dispatch'] for x in comment['rows']]==[x['dispatch'] for x in rows[0]['rows']]
assert comment['source_constraint_state']=='pending_independent_source_review' and comment['source_constraint_count']==5
comment['applied_patch']={'path':str(patch.relative_to(root)),'sha256':hashlib.sha256(patch.read_bytes()).hexdigest(),
 'source_before_sha256':hashlib.sha256(original_hook).hexdigest(),'source_after_sha256':hashlib.sha256(hook.read_bytes()).hexdigest()}
hook.write_bytes(original_hook)
view=tree/'core/core-frontend/src/views/chart/components/views/index.vue'
original_view=view.read_bytes()
patch=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-observer-delta-r002/layout-only-control.patch'
patched=subprocess.run(['patch','--batch','--forward','-p0','-i',str(patch)],cwd=tree,capture_output=True)
(logs/'layout-patch.stdout').write_bytes(patched.stdout)
assert patched.returncode==0,patched.stderr
layout=run('layout-only-query',['--case','S049-CAPABILITY-QUERY-ADAPTER'],0)
layout['applied_patch']={'path':str(patch.relative_to(root)),'sha256':hashlib.sha256(patch.read_bytes()).hexdigest(),
 'source_before_sha256':hashlib.sha256(original_view).hexdigest(),'source_after_sha256':hashlib.sha256(view.read_bytes()).hexdigest()}
view.write_bytes(original_view)
mutant=subprocess.run(['node',str(out/'mutate-identity-guard-r001.mjs'),str(tree)],capture_output=True)
(logs/'mutant-transform.stdout').write_bytes(mutant.stdout)
(logs/'mutant-transform.stderr').write_bytes(mutant.stderr)
assert mutant.returncode==0,mutant.stderr
mutated=run('identity-guard-omitted',['--trace','S049-CAPABILITY-QUERY-ADAPTER/metadata-mismatch'],1)
mutated['mutation']=json.loads(mutant.stdout)
row=mutated['rows'][0]
invalid=row['metadata_controls']['invalid']
assert invalid['metadata_get_count']>0 and invalid['actual_ready_count']>0 and invalid['response_identity_fields_match'] is False
assert any(x['predicate']=='response_identity_before_metadata_check' for x in row['violations'])
view.write_bytes(original_view)
report={'schema_version':'s049_source_form_controls_v1','all_expected':True,'tree':str(tree),
 'formal_production_workspace_writes':0,'rows':rows,'source_after_restored':{
  'hook':hashlib.sha256(hook.read_bytes()).hexdigest(),'view':hashlib.sha256(view.read_bytes()).hexdigest()}}
(logs/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'all_expected':True,'controls':len(rows),'mutant_metadata_reads':invalid['metadata_get_count']}))
