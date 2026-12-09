import copy,hashlib,importlib.util,json,subprocess
from pathlib import Path
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/builder-output-r001';tree=out/'replay-tree-r002';script=tree/'core/core-frontend/tests/quality/create-replay.py';spec=importlib.util.spec_from_file_location('candidate_replay',script);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);inputs=json.loads((tree/'core/core-frontend/tests/quality/replay-inputs-r001.json').read_text());reports=[]
for kind in ['omission','command-digest','identity']:
 changed=copy.deepcopy(inputs)
 if kind=='omission':changed['s050_frozen_inputs_r001']['files'].pop()
 if kind=='command-digest':changed['s050_frozen_inputs_r001']['files'][0]['sha256']='0'*64
 if kind=='identity':changed['s050_frozen_inputs_r001']['case_ids'][0]='changed'
 try:module.validate_s050_inputs(tree,changed)
 except RuntimeError as e:
  assert str(e)=='S050_INPUT_GROUP_DRIFT';reports.append({'id':kind,'rejected':True,'fingerprint':str(e)})
 else:raise RuntimeError('CONTROL_NOT_REJECTED')
p=tree/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-r002.md';data=p.read_bytes()
try:
 p.write_bytes(data+b'\ndrift\n')
 try:module.validate_s050_inputs(tree,inputs)
 except RuntimeError as e:
  assert str(e).startswith('S050_INPUT_BYTE_DRIFT');reports.append({'id':'actual-byte-drift','rejected':True,'fingerprint':str(e)})
 else:raise RuntimeError('BYTE_DRIFT_NOT_REJECTED')
finally:p.write_bytes(data)
p=tree/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001/fixtures-r001.json';data=p.read_bytes()
try:
 p.unlink();argv=['node','tests/quality/s050-query-rebuild/check.mjs'];r=subprocess.run(argv,cwd=tree/'core/core-frontend',capture_output=True,text=True);assert r.returncode!=0;assert 'ENOENT' in r.stderr;reports.append({'id':'missing-real-fixture','rejected':True,'argv':argv,'exit':r.returncode,'execution_verdict':'error','behavior':'not_evaluated','fingerprint':'ENOENT'})
finally:p.write_bytes(data)
records=json.loads((out/'replay-manifest-r002.json').read_text())['files'];matches=[]
for row in records:
 source=root/row['path'];candidate=tree/row['path'];expected=row['sha256'];a=hashlib.sha256(source.read_bytes()).hexdigest();b=hashlib.sha256(candidate.read_bytes()).hexdigest();assert a==b==expected,row['path'];matches.append(row['path'])
(out/'replay-controls.json').write_text(json.dumps({'controls':reports,'restored_all_manifest_bytes':True,'source_candidate_sha_matches':len(matches),'s050_validation_after_restore':module.validate_s050_inputs(tree,inputs)},ensure_ascii=False,indent=2)+'\n');print(json.dumps({'controls':len(reports),'sha_matches':len(matches)}))
