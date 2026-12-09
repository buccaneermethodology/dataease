import copy,hashlib,importlib.util,json,shutil
from pathlib import Path
root=Path.cwd();base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'source-binding-builder-output-r001';tree=out/'input-controls-tree';inputs=json.loads((root/'core/core-frontend/tests/quality/replay-inputs-r001.json').read_text());group=inputs['s050_s048_source_binding_inputs_r001'];files=[r['path'] for r in group['files']]+['core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs',group['source_path']]
for name in files:
 p=tree/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/name,p)
spec=importlib.util.spec_from_file_location('live_create_replay',root/'core/core-frontend/tests/quality/create-replay.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);healthy=module.validate_s048_source_binding_inputs(tree,inputs);controls=[]
def reject(label,changed,expected):
 try:module.validate_s048_source_binding_inputs(tree,changed)
 except RuntimeError as e:
  assert expected in str(e),(label,str(e));controls.append({'id':label,'rejected':True,'fingerprint':str(e)})
 else:raise RuntimeError(label+' NOT_REJECTED')
for label in ['missing-group','wrong-schema','omitted-input','wrong-declared-digest']:
 changed=copy.deepcopy(inputs)
 if label=='missing-group':del changed['s050_s048_source_binding_inputs_r001']
 elif label=='wrong-schema':changed['s050_s048_source_binding_inputs_r001']['schema_version']='unknown'
 elif label=='omitted-input':changed['s050_s048_source_binding_inputs_r001']['files'].pop()
 else:changed['s050_s048_source_binding_inputs_r001']['files'][0]['sha256']='0'*64
 reject(label,changed,'S048_BINDING_INPUT_SCHEMA' if label in ['missing-group','wrong-schema'] else 'S048_BINDING_INPUT_GROUP_DRIFT')
for label,name in [('actual-proof-missing',group['files'][0]['path']),('actual-maintained-record-missing','core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json')]:
 p=tree/name;data=p.read_bytes()
 try:p.unlink();reject(label,inputs,'S048_BINDING_INPUT_MISSING')
 finally:p.write_bytes(data)
for label,name in [('actual-proof-drift',group['files'][0]['path']),('actual-record-drift','core/core-frontend/tests/quality/s049-paste-reliability/s048-source-evolution-r001.json')]:
 p=tree/name;data=p.read_bytes()
 try:p.write_bytes(data+b'\n');reject(label,inputs,'S048_BINDING_INPUT_BYTE_DRIFT')
 finally:p.write_bytes(data)
p=tree/'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs';data=p.read_bytes()
try:p.unlink();reject('actual-helper-missing',inputs,'S048_BINDING_RESOLVER_EXECUTION')
finally:p.write_bytes(data)
p=tree/group['source_path'];data=p.read_bytes()
try:p.write_bytes(data+b'\n');reject('actual-source-unknown',inputs,'S048_SOURCE_DRIFT:UNKNOWN_BYTES')
finally:p.write_bytes(data)
assert module.validate_s048_source_binding_inputs(tree,inputs)==healthy
before=json.loads((base/'source-binding-before-r001/core/core-frontend/tests/quality/replay-inputs-r001.json').read_text());same=copy.deepcopy(inputs);del same['s050_s048_source_binding_inputs_r001'];assert same==before
shutil.rmtree(tree);(out/'replay-input-controls.json').write_text(json.dumps({'healthy_actual_resolver':healthy,'controls':controls,'existing_groups_unchanged':True,'restored_healthy_result_equal':True,'cleanup_tree_removed':not tree.exists()},ensure_ascii=False,indent=2)+'\n');print(json.dumps({'controls':len(controls),'existing_groups_unchanged':True,'cleanup':True}))
