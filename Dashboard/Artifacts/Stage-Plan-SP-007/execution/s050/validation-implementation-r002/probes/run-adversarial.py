from pathlib import Path
import shutil,subprocess,json,time,hashlib,gzip,datetime,importlib.util,copy,os
out=Path(__file__).resolve().parent;root=out/'replay-tree';tree=out/'mutation-tree';shutil.rmtree(tree) if tree.exists() else None;shutil.copytree(root,tree,symlinks=True);front=tree/'core/core-frontend';folder=front/'tests/quality/s049-paste-reliability';results=[]
def digest(b):return hashlib.sha256(b).hexdigest()
def run(label,argv,cwd=front,expect=0):
 cached=out/(label+'.stdout.gz')
 if cached.exists():
  report=json.JSONDecoder().raw_decode(gzip.decompress(cached.read_bytes()).decode())[0];results.append({'id':label,'reused_original_observed_execution':True,'exit':expect,'stdout_sha256':digest(gzip.decompress(cached.read_bytes())),'run_started_at':report.get('started_at'),'run_finished_at':report.get('finished_at')});return report
 t=time.monotonic();at=datetime.datetime.now(datetime.timezone.utc).isoformat();p=subprocess.run(argv,cwd=cwd,capture_output=True,timeout=240)
 (out/(label+'.stdout.gz')).write_bytes(gzip.compress(p.stdout,mtime=0));(out/(label+'.stderr')).write_bytes(p.stderr)
 row={'id':label,'argv':argv,'cwd':str(cwd),'start':at,'duration_ms':round((time.monotonic()-t)*1000),'exit':p.returncode,'stdout_sha256':digest(p.stdout),'stderr_sha256':digest(p.stderr)};results.append(row);print(json.dumps(row),flush=True);assert p.returncode==expect,(label,p.stderr[-1000:]);return json.JSONDecoder().raw_decode(p.stdout.decode())[0]
# The two routing variants share exactly the same bad helper and actual invalid S048 source.
helper=folder/'s048-source-binding.mjs';healthy=helper.read_bytes();text=healthy.decode();text=text.replace("demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')","demand(true, 'UNKNOWN_BYTES')").replace("demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')","demand(true, 'EXACT_ONE_LINE')");assert text!=healthy.decode();helper.write_text(text)
source=front/'tests/quality/s048-lifecycle-save/check.mjs';good=source.read_bytes();source.write_bytes(good+b'\n');badsha=digest(source.read_bytes());weaksha=digest(helper.read_bytes())
check=folder/'check.mjs';hooked=check.read_text();unhooked=hooked.replace("trace.case_id === 'S049-REGRESSION-S048' ? await runS048SourceBindingControls(root) : null","null").replace("...sourceBindingControls.source_refs","...(sourceBindingControls?.source_refs || [])");assert unhooked!=hooked
(out/'unhooked-check.mjs').write_text(unhooked);(out/'weak-helper.mjs').write_bytes(helper.read_bytes())
driver="""import {pathToFileURL} from 'node:url';const dir=process.cwd();const {loadRegistry}=await import(pathToFileURL(dir+'/tests/quality/s049-paste-reliability/registry.mjs'));const a=await loadRegistry();const old=JSON.stringify(a.s048_regression);const {run}=await import(pathToFileURL(dir+'/tests/quality/s049-paste-reliability/check.mjs'));const x=await run(['--case','S049-REGRESSION-S048','--trace','S049-REGRESSION-S048/default']);if(JSON.stringify(a.s048_regression)!==old)throw Error('PARENT_MUTATION');console.log(JSON.stringify(x.report));process.exitCode=x.exit;"""
check.write_text(unhooked);a=run('weak-unhooked',['node','--input-type=module','-e',driver]);check.write_text(hooked);b=run('weak-hooked',['node','--input-type=module','-e',driver],expect=2)
for label,report in [('weak-unhooked',a),('weak-hooked',b)]:
 refs={}
 def walk(x):
  if isinstance(x,dict):
   if 'path'in x and 'sha256'in x and isinstance(x['path'],str):refs[(x['path'],x['sha256'])]=x
   for v in x.values():walk(v)
  elif isinstance(x,list):
   for v in x:walk(v)
 # Only runtime source refs represent currently executed files, unlike the read-only parent identity.
 allrefs=list(report['test_source_refs'])
 for row in report['results']:allrefs.extend(row.get('source_refs',[]))
 for ref in allrefs:
  f=tree/ref['path'];data=(unhooked.encode() if label=='weak-unhooked' and ref['path'].endswith('/s049-paste-reliability/check.mjs') else f.read_bytes());assert digest(data)==ref['sha256'],(label,ref)
 assert report['source_drift']==[]
r=b['results'][0];control=r['observations']['s048_source_binding_controls'];assert control['executed']==4 and control['passed']==3;assert 'SB-004-UNKNOWN-BYTE:MISSING_REJECTION' in r['error']['message'];assert control['results'][-1]['input_sha256']==badsha;assert control['tested_helper']['sha256']==weaksha
assert a['results'][0]['behavior_verdict']=='pass';assert r['execution_verdict']=='error' and r['behavior_verdict']=='not_observed'
helper.write_bytes(healthy);source.write_bytes(good)
# N02: use unchanged actual controller, remove actual adjacent helper before persistent reads.
tmp=out/'controlled-tmp';tmp.mkdir();missing="""import * as fs from 'node:fs/promises';import os from 'node:os';import {syncBuiltinESMExports} from 'node:module';import {pathToFileURL} from 'node:url';const root=process.argv[1],tmp=process.argv[2];const old=os.tmpdir;os.tmpdir=()=>tmp;syncBuiltinESMExports();try{const {runS048SourceBindingControls}=await import(pathToFileURL(root+'/core/core-frontend/tests/quality/s049-paste-reliability/check-s048-source-binding.mjs'));let e;try{await runS048SourceBindingControls(root)}catch(x){e=x}const files=await fs.readdir(tmp);if(e?.code!=='ENOENT'||files.length)throw Error('MISSING_HELPER_CLEANUP');console.log(JSON.stringify({error_code:e.code,files,new_directories:files.length,controller_unchanged:true}));}finally{os.tmpdir=old;syncBuiltinESMExports()}"""
helper.unlink();n=run('missing-helper',['node','--input-type=module','-e',missing,str(tree),str(tmp)]);helper.write_bytes(healthy);tmp.rmdir()
# Independently invoke the actual replay validator and ten frozen input failure classes.
spec=importlib.util.spec_from_file_location('validator_create_replay',front/'tests/quality/create-replay.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);inputs=json.loads((front/'tests/quality/replay-inputs-r001.json').read_text());group=inputs['s050_s048_source_binding_inputs_r001'];healthyResult=mod.validate_s048_source_binding_inputs(tree,inputs);controls=[]
def reject(label,x,fingerprint):
 try:mod.validate_s048_source_binding_inputs(tree,x)
 except RuntimeError as e:assert fingerprint in str(e),(label,str(e));controls.append({'id':label,'rejected':True,'fingerprint':str(e).splitlines()[0]})
 else:raise AssertionError(label)
for label in ['missing-group','wrong-schema','omitted-input','wrong-digest']:
 x=copy.deepcopy(inputs)
 if label=='missing-group':del x['s050_s048_source_binding_inputs_r001']
 elif label=='wrong-schema':x['s050_s048_source_binding_inputs_r001']['schema_version']='invalid'
 elif label=='omitted-input':x['s050_s048_source_binding_inputs_r001']['files'].pop()
 else:x['s050_s048_source_binding_inputs_r001']['files'][0]['sha256']='0'*64
 reject(label,x,'S048_BINDING_INPUT_SCHEMA' if label in ['missing-group','wrong-schema'] else 'S048_BINDING_INPUT_GROUP_DRIFT')
for label,name,operation,expected in [('proof-missing',group['files'][0]['path'],'delete','S048_BINDING_INPUT_MISSING'),('record-missing',str((folder/'s048-source-evolution-r001.json').relative_to(tree)),'delete','S048_BINDING_INPUT_MISSING'),('proof-drift',group['files'][0]['path'],'append','S048_BINDING_INPUT_BYTE_DRIFT'),('record-drift',str((folder/'s048-source-evolution-r001.json').relative_to(tree)),'append','S048_BINDING_INPUT_BYTE_DRIFT'),('helper-missing',str(helper.relative_to(tree)),'delete','S048_BINDING_RESOLVER_EXECUTION'),('source-unknown',group['source_path'],'append','S048_SOURCE_DRIFT:UNKNOWN_BYTES')]:
 p=tree/name;data=p.read_bytes()
 try:
  if operation=='delete':p.unlink()
  else:p.write_bytes(data+b'\n')
  reject(label,inputs,expected)
 finally:p.write_bytes(data)
assert mod.validate_s048_source_binding_inputs(tree,inputs)==healthyResult
shutil.rmtree(tree)
summary={'runs':results,'weak_helper_sha256':weaksha,'same_invalid_input_sha256':badsha,'same_helper_and_input_both_routes':True,'unhooked_exit':0,'hooked_exit':2,'hooked_executed':4,'hooked_passed':3,'fingerprint':r['error']['message'],'both_source_drift_empty':True,'actual_refs_verified':True,'missing_helper':n,'replay_input_controls':controls,'replay_healthy_restored_same':True,'cleanup':not tree.exists()}
(out/'adversarial-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'done':True,'controls':len(controls),'cleanup':not tree.exists()}))
