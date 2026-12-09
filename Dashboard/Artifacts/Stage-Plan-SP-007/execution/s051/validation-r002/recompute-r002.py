import hashlib, json, difflib, importlib.util, tempfile, shutil
from pathlib import Path
root=Path(__file__).resolve().parents[6]
base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051'
out=Path(__file__).parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
load=lambda p:json.loads(p.read_text())
report={'checks':[],'failures':[]}
def check(ok,label,**data):
    report['checks'].append({'check':label,'pass':bool(ok),**data})
    if not ok:report['failures'].append({'check':label,**data})
card=load(base/'validation-package-r002/card.json')
for ref in card['base_context_refs']:check(sha(root/ref['path'])==ref['sha256'],'card_input',path=ref['path'])
current=load(base/'candidate-r002/manifest.json')
patch=''
for row in current['files']:
    p=root/row['path'];before=root/row['before_snapshot'] if row['before_exists'] else None
    check(sha(p)==sha(root/row['after_snapshot'])==row['sha256'],'aggregate_candidate',path=row['path'])
    check(not before or sha(before)==row['before_sha256'],'aggregate_before',path=row['path'])
    patch+=''.join(difflib.unified_diff((before.read_text() if before else '').splitlines(keepends=True),p.read_text().splitlines(keepends=True),fromfile='a/'+row['path'] if before else '/dev/null',tofile='b/'+row['path']))
check(patch==(base/'candidate-r002/candidate.patch').read_text(),'whole_15_patch')
before=load(base/'repair-before-r001/manifest.json');changed=[];preserved=[];repair_patch=''
for row in before['files']:
    p=root/row['path'];b=root/row['snapshot']
    check(sha(b)==row['sha256'],'repair_before_integrity',path=row['path'])
    if sha(p)==row['sha256']:preserved.append(row['path'])
    else:
        changed.append(row['path'])
        repair_patch+=''.join(difflib.unified_diff(b.read_text().splitlines(keepends=True),p.read_text().splitlines(keepends=True),fromfile='repair-before/'+row['path'],tofile='candidate/'+row['path']))
check(len(changed)==6 and len(preserved)==9,'six_changed_nine_preserved',changed=changed,preserved=preserved)
check(repair_patch==(base/'repair-output-r001/repair-candidate.patch').read_text(),'whole_6_repair_patch')
focused=load(out/'independent-focused-r002.json');previous=load(base/'validation-r001/independent-focused-r001.json')
check(focused['execution_ok'] and focused['classification']=='green','independent_maintenance_execution')
check([x['id'] for x in focused['results']]==[x['id'] for x in previous['results']],'203_record_identity_sequence',records=len(focused['results']),distinct_ids=len(set(x['id'] for x in focused['results'])))
check([(x['id'],x['fixture_sha256']) for x in focused['s049_affected_results']]==[(x['id'],x['fixture_sha256']) for x in previous['s049_affected_results']],'48_trace_identity_sequence')
check(all(x['execution_verdict']=='ok' and x['behavior_verdict']=='pass' for x in focused['s049_affected_results']),'48_trace_verdicts')
check(len(focused['repair_results'])==4 and len(focused['repair_controls'])==2,'4_repair_2_controls')
def clean(row):return row['descriptors_restored'] and row['temp_removed'] and not row['cleanup_errors'] and row['module_cache_removed'] and row['vue_setters_restored'] and not row['remaining_pinia_store_ids']
check(len(focused['cleanups'])==16 and all(map(clean,focused['cleanups'])),'16_normal_full_cleanup')
check(all(x['exit']==1 and x['classification']=='bounded_negative_control_assertion' and all(map(clean,x['cleanup'])) for x in focused['repair_controls']),'two_negative_target_assertions_cleanup')
for ref in focused['source_refs']:check(sha(root/ref['path'])==ref['sha256'],'independent_source_ref',path=ref['path'])
bindings={x['path']:x for x in focused['caller_bindings']}
check(len(bindings)==2,'actual_two_callers',paths=list(bindings))
for p,row in bindings.items():check(sha(root/p)==row['source_sha256'],'actual_caller_binding_source',path=p)
replay=load(base/'repair-output-r001/replay-manifest-r001.json');rr=Path(replay['replay_root'])
for row in replay['files']:check(sha(root/row['path'])==sha(rr/row['path'])==row['sha256'],'replay_source_copy_manifest',path=row['path'])
check(len(replay['files'])==2592,'replay_file_count')
check(sha(Path(replay['archive']['path']))==replay['archive']['sha256'],'replay_archive_digest')
check((rr/'core/core-frontend/node_modules').resolve()==Path(replay['prepared_dependencies']['node_modules']).resolve(),'explicit_preinstalled_dependencies')
spec=importlib.util.spec_from_file_location('replay',root/'core/core-frontend/tests/quality/create-replay.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
inputs=load(root/'core/core-frontend/tests/quality/replay-inputs-r001.json')
for fn in [module.validate_s051_inputs,module.validate_s051_repair_inputs]:check(fn(root,inputs)==fn(rr,inputs),'nine_input_groups_source_copy',function=fn.__name__)
old_inputs=load(base/'repair-before-r001/files/core/core-frontend/tests/quality/replay-inputs-r001.json')
check(all(inputs[key]==value for key,value in old_inputs.items()),'all_historical_input_groups_unchanged')
with tempfile.TemporaryDirectory(prefix='replay-controls-',dir=out) as name:
    temp=Path(name)
    for row in inputs['s051_repair_frozen_inputs_r001']['files']:
        p=temp/row['path'];p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/row['path'],p)
    first=temp/inputs['s051_repair_frozen_inputs_r001']['files'][0]['path'];data=first.read_bytes()
    for kind in ['missing','digest','group-omission']:
        bad=json.loads(json.dumps(inputs))
        if kind=='missing':first.unlink()
        elif kind=='digest':first.write_bytes(b'bad-digest')
        else:bad['s051_repair_frozen_inputs_r001']['files'].pop()
        try:module.validate_s051_repair_inputs(temp,bad);error=None
        except RuntimeError as e:error=str(e)
        check(error is not None,'independent_replay_control',kind=kind,error=error)
        first.write_bytes(data)
root_result=base/'root-delta-root-readback-r001.json';logs_index=base/'root-delta-regression-r001/log-index-r001.json'
check(sha(root_result)=='4e6d960fd99ed5e31db4d77517ef88e35f88ac0ae20159f61e2ec7de8612f22e','pinned_root_readback')
check(sha(logs_index)=='2299c17c9afe1e9cb8e52bd2fd3c8bf8a9cb8a0a91a62865e5d633a956c8c148','pinned_root_log_index')
for ref in load(logs_index)['files']:
    p=root/ref['path'];check(sha(p)==ref['sha256'] and p.stat().st_size==ref['bytes'],'root_delta_log',path=ref['path'])
r=load(root_result);matrix=load(base/'root-delta-regression-r001/results.json');old=load(base/'root-regression-r001/logs/results.json');prior_readback=load(base/'root-regression-r001/root-readback-r001.json')
check(r['process_exit']==0 and matrix['selected']==matrix['passed']==58 and matrix['fresh_executed']==57 and matrix['reused']==1,'root_57_fresh_1_reused_58_coverage')
for now,oldrow in zip(matrix['results'],old['results']):
    check(all(now[k]==oldrow[k] for k in ['path','group','argv','execution_limits']),'all58_selection_argv_limits',path=now['path'])
    check(now['exit']==0 and not now['error'] and not now['error_code'] and not now['signal'],'root_row_exit',path=now['path'])
reused=[x for x in matrix['results'] if x['execution_mode']=='reused_prior_execution'];fresh=[x for x in matrix['results'] if x['execution_mode']=='fresh_execution']
check(len(fresh)==57 and len(reused)==1 and reused[0]['path']=='tests/quality/s049-paste-reliability/check.mjs','exact_reused_entry')
expected={x['path']:x['sha256'] for x in prior_readback['actual_source_refs']}
check(len(expected)==102 and not set(changed).intersection(expected),'six_repairs_disjoint_original102',intersection=sorted(set(changed).intersection(expected)))
for phase in ['before','after']:
    proof=matrix['reuse_proof'][phase]
    check(len(proof)==102 and {x['path']:x['sha256'] for x in proof}==expected,'reuse_proof_exact',phase=phase)
    for row in proof:check(sha(root/row['path'])==row['actual_sha256']==row['sha256'],'current102_source_identity',phase=phase,path=row['path'])
for ref in [matrix['reuse_proof']['prior_readback'],matrix['reuse_proof']['prior_log_index'],*r['outputs']]:check(sha(root/ref['path'])==ref['sha256'],'root_evidence_ref',path=ref['path'])
root_new=load(base/'root-delta-regression-r001/58-tests_quality_s051-diagnostic-cost_check.mjs.stdout')
check(root_new['passed']==203 and root_new['repair_passed']==4 and root_new['repair_controls']==2 and root_new['execution_ok'],'root_new_entry_summary')
report['summary']={'checks':len(report['checks']),'failures':len(report['failures']),'aggregate_sources':15,'repair_files':len(changed),'preserved_files':len(preserved),'replay_files':2592,'frozen_inputs':9,'fresh_root_entries':57,'reused_root_entries':1,'coverage':58,'unchanged_s049_sources':102,'independent_current_sources':len(focused['source_refs']),'original_records':203,'repair_cases':4,'repair_controls':2,'changed_paths':changed}
(out/'recompute-result-r002.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report['summary'],ensure_ascii=False))
if report['failures']:print(json.dumps(report['failures'],ensure_ascii=False));raise SystemExit(1)
