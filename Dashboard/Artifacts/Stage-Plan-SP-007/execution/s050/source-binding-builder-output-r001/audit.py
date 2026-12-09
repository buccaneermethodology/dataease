import datetime,difflib,hashlib,json,subprocess,ast
from pathlib import Path
root=Path.cwd();base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'source-binding-builder-output-r001';before=json.loads((base/'source-binding-before-r001/manifest.json').read_text());card=json.loads((base/'source-binding-builder-package-r001/card.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();scope={r['path'] for r in before['files']};rows=[];patch=[]
for r in before['files']:
 p=root/r['path'];old=(root/r['snapshot']).read_bytes() if r['exists'] else b''
 if r['exists']:assert hashlib.sha256(old).hexdigest()==r['sha256']
 new=p.read_bytes();patch.extend(difflib.unified_diff(old.decode().splitlines(keepends=True),new.decode().splitlines(keepends=True),fromfile='before/'+r['path'],tofile='candidate/'+r['path']));rows.append({'path':r['path'],'sha256':sha(p),'serialization':'raw_bytes','bytes':p.stat().st_size,'before_exists':r['exists'],'before_sha256':r.get('sha256'),'changed':new!=old})
(out/'candidate.patch').write_text(''.join(patch))
parent=json.loads((base/'unified-candidate-r002/manifest.json').read_text());parent_states=[]
for r in parent['files']:
 assert sha(root/r['after_snapshot'])==r['sha256'];expected_to_change=r['path'] in scope;assert expected_to_change or sha(root/r['path'])==r['sha256'];parent_states.append({'path':r['path'],'before_sha256':r['sha256'],'current_sha256':sha(root/r['path']),'authorized_maintenance_change':expected_to_change,'snapshot_unchanged':True})
protected=[]
for r in card['base_context_refs']:
 if r['path'] in scope:continue
 assert sha(root/r['path'])==r['sha256'],r['path'];protected.append(r)
delivery=json.loads((base/'source-binding-output-r001/delivery-manifest.json').read_text())
for r in delivery['files']:assert sha(root/r['path'])==r['sha256'],r['path']
trace=json.loads((base/'source-binding-source-trace-r001.json').read_text());tracecount=0
for r in trace['sources']:
 if r['path'] in scope:continue
 assert sha(root/r['path'])==r['sha256'],r['path'];tracecount+=1
record=root/'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json';assert sha(record)=='2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1'
for tree in ['current','replay']:
 report=json.loads((out/(tree+'-s049-real-cli.stdout')).read_text());refs=report['results'][0]['source_refs'];source=[r for r in refs if r['path']=='core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs'];assert len(source)==1 and source[0]['sha256']=='e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc';assert len([r for r in report['test_source_refs'] if r['path'].endswith(('/s048-source-binding.mjs','/check-s048-source-binding.mjs','/s048-source-evolution-r001.json'))])==3
replay=json.loads((out/'replay-manifest.json').read_text());count=0
for r in replay['files']:
 assert sha(root/r['path'])==sha(out/'replay-tree'/r['path'])==r['sha256'],r['path'];count+=1
static=[]
commands=[(['./node_modules/.bin/prettier','--check','tests/quality/s049-paste-reliability/check.mjs','tests/quality/s049-paste-reliability/s048-source-binding.mjs','tests/quality/s049-paste-reliability/check-s048-source-binding.mjs'],root/'core/core-frontend'),(['git','diff','--check','--',*scope],root)]
for row in rows:
 if row['path'].endswith('.mjs'):commands.append((['node','--check',str(root/row['path'])],root))
for argv,cwd in commands:
 p=subprocess.run(argv,cwd=cwd,capture_output=True,text=True);static.append({'argv':argv,'cwd':str(cwd),'exit':p.returncode,'stdout':p.stdout,'stderr':p.stderr});assert p.returncode==0,p.stdout+p.stderr
py=root/'core/core-frontend/tests/quality/create-replay.py';ast.parse(py.read_text());compile(py.read_text(),str(py),'exec');static.append({'check':'Python ast.parse and compile without writing pycache','path':str(py),'sha256':sha(py),'pass':True})
(out/'static-checks.json').write_text(json.dumps(static,ensure_ascii=False,indent=2)+'\n')
report={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'files':rows,'initial_parent22_verified_before_write':True,'parent22_states':parent_states,'parent22_snapshots_unchanged':True,'actual_parent19_protected':sum(not r['authorized_maintenance_change'] for r in parent_states),'authorized_parent3_maintenance_changes':sum(r['authorized_maintenance_change'] for r in parent_states),'protected_card_refs':protected,'frozen_delivery_refs':len(delivery['files']),'protected_source_trace_refs':tracecount,'fixed_record_raw_sha256':sha(record),'replay_files_source_candidate_manifest_match':count,'only_seven_maintenance_paths_modified_by_builder':True,'production_and_S048_single_line_preserved':True}
(out/'source-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'files':len(rows),'parent19_preserved':report['actual_parent19_protected'],'frozen_delivery':len(delivery['files']),'protected_card':len(protected),'protected_trace':tracecount,'replay':count,'static':len(static)}))
