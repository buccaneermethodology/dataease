import hashlib, json, difflib, importlib.util, tempfile, shutil
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[6]
base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051'
out=Path(__file__).parent
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
load=lambda p: json.loads(p.read_text())
report={'reviewer':'/root/s051_validator','checks':[],'failures':[]}
def require(ok, label, **data):
    report['checks'].append({'check':label,'pass':bool(ok),**data})
    if not ok: report['failures'].append(label)
card=load(base/'validation-package-r001/card.json')
for ref in card['base_context_refs']:
    require(sha(root/ref['path'])==ref['sha256'],'card_input',path=ref['path'])
manifest=load(base/'candidate-r001/manifest.json')
patch=''
for row in manifest['files']:
    p=root/row['path']; a=root/row['after_snapshot']
    require(sha(p)==sha(a)==row['sha256'],'candidate_current_snapshot',path=row['path'])
    before=root/row['before_snapshot'] if row['before_exists'] else None
    require(not before or sha(before)==row['before_sha256'],'before_snapshot',path=row['path'])
    patch+=''.join(difflib.unified_diff((before.read_text() if before else '').splitlines(keepends=True),p.read_text().splitlines(keepends=True),fromfile='a/'+row['path'] if before else '/dev/null',tofile='b/'+row['path']))
require(patch==(base/'candidate-r001/candidate.patch').read_text(),'entire_patch_exact',files=len(manifest['files']))
trace=load(base/'source-trace-r003.json')
before_paths={row['path']:root/row['before_snapshot'] for row in manifest['files'] if row['before_exists']}
for row in trace['source_assertions']:
    ref=row['source']; p=before_paths.get(ref['path'],root/ref['path'])
    require(sha(p)==ref['sha256'],'design_source_before_identity',id=row['id'],path=ref['path'])
    fragment='\n'.join(p.read_text().splitlines()[row['line_start']-1:row['line_end']])
    require(hashlib.sha256(fragment.encode()).hexdigest()==row['fragment_sha256'],'design_fragment',id=row['id'])
for row in trace['production_relevant_api_call_sites']:
    p=before_paths.get(row['path'],root/row['path'])
    require(p.read_text().splitlines()[row['line']-1].strip()==row['source_text'].strip(),'historical_callsite',path=row['path'],line=row['line'])
focused=load(out/'independent-focused-r001.json')
for ref in focused['source_refs']:
    require(sha(root/ref['path'])==ref['sha256'],'executed_source_ref',path=ref['path'])
require(focused['execution_ok'] and focused['classification']=='green' and len(focused['results'])==203,'independent_203')
require(len(focused['s049_affected_results'])==48 and all(x['execution_verdict']=='ok' and x['behavior_verdict']=='pass' for x in focused['s049_affected_results']),'independent_48_s049')
require(all(x['descriptors_restored'] and x['temp_removed'] and not x['cleanup_errors'] and x['module_cache_removed'] and x['vue_setters_restored'] and not x['remaining_pinia_store_ids'] for x in focused['cleanups']),'independent_15_cleanup',count=len(focused['cleanups']))
replay=load(base/'builder-output-r001/replay-manifest-r003.json')
rr=Path(replay['replay_root'])
for row in replay['files']:
    require(sha(rr/row['path'])==row['sha256']==sha(root/row['path']),'replay_file_identity',path=row['path'])
require(sha(Path(replay['archive']['path']))==replay['archive']['sha256'],'replay_archive')
require((rr/'core/core-frontend/node_modules').resolve()==Path(replay['prepared_dependencies']['node_modules']).resolve(),'explicit_dependency_symlink')
spec=importlib.util.spec_from_file_location('replay',root/'core/core-frontend/tests/quality/create-replay.py'); module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
inputs=load(root/'core/core-frontend/tests/quality/replay-inputs-r001.json')
require(module.validate_s051_inputs(root,inputs)==module.validate_s051_inputs(rr,inputs),'replay_inputs_source_and_copy')
controls=[]
with tempfile.TemporaryDirectory(prefix='input-controls-',dir=out) as name:
    temp=Path(name)
    for row in inputs['s051_frozen_inputs_r001']['files']:
        p=temp/row['path'];p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/row['path'],p)
    first=temp/inputs['s051_frozen_inputs_r001']['files'][0]['path']; original=first.read_bytes()
    for kind in ['missing','digest','group-omission']:
        changed=json.loads(json.dumps(inputs))
        if kind=='missing':first.unlink()
        elif kind=='digest':first.write_bytes(b'corrupted')
        else:changed['s051_frozen_inputs_r001']['files'].pop()
        try:module.validate_s051_inputs(temp,changed);error=None
        except RuntimeError as e:error=str(e)
        require(error is not None,'independent_replay_negative',control=kind,error=error)
        first.write_bytes(original)
        controls.append({'control':kind,'error':error})
report['summary']={'checks':len(report['checks']),'failures':len(report['failures']),'candidate_files':14,'replay_files':len(replay['files']),'independent_results':len(focused['results']),'s049_affected':len(focused['s049_affected_results']),'controls':controls}
(out/'recompute-result-r001.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report['summary'],ensure_ascii=False))
if report['failures']:raise SystemExit(1)
