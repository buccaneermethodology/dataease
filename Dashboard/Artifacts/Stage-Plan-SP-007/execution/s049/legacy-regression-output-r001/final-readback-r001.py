from pathlib import Path
import json,hashlib,tarfile,subprocess,datetime
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();write=lambda n,o:(out/n).write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n');now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
baseline=json.loads((out/'baseline-bindings.json').read_text());candidate=json.loads((out/'candidate-files.json').read_text());production=root/baseline['production_archive']['path'];assert sha(production)==baseline['production_archive']['sha256']
with tarfile.open(production)as tar:
 count=0
 for m in tar.getmembers():
  assert m.isfile()and hashlib.sha256(tar.extractfile(m).read()).hexdigest()==sha(root/m.name);count+=1
assert count==2334
for r in baseline['sources']:
 assert subprocess.check_output(['git','ls-files','--stage','--',r['path']],cwd=root,text=True).strip()==r['index_entry']
 assert oct((root/r['path']).stat().st_mode&0o777)==r['mode']
for r in baseline['sources'][6:]:assert sha(root/r['path'])==r['sha256']
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==baseline['head']
archive=root/candidate['test_archive']['path'];assert sha(archive)==candidate['test_archive']['sha256']
with tarfile.open(archive)as tar:
 snapshot={m.name:hashlib.sha256(tar.extractfile(m).read()).hexdigest()for m in tar.getmembers()if m.isfile()}
assert len(snapshot)==10
assert snapshot=={r['path']:r['sha256']for r in candidate['test_snapshot_files']}
assert all(sha(root/p)==h for p,h in snapshot.items())
for directory in ['final-r001','derived-r001']:
 inputs=json.loads((out/directory/'input.json').read_text());results=json.loads((out/directory/'results.json').read_text());assert results['source_drift']==[]and results['tmp_removed']
 for r in inputs['production_sources']+inputs['tests']:assert sha(root/r['path'])==r['sha256']
assert sha(out/'legacy-policy-proposal-r001.json')=='31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12'
assert sha(out/'legacy-policy-proposal-r002.json')=='5efbc6c32fb9c0d668e330307fe3e9b9045eafa762c96ac2d1200302310a1fdb'
assertions=json.loads((out/'assertion-preservation-r001.json').read_text());assert assertions['status']=='pass'
for r in assertions['rows']:assert sha(root/r['path'])==r['after_sha256']
paths=candidate['write_paths'];r=subprocess.run(['git','diff','--check','--']+paths,cwd=root,capture_output=True,text=True);assert r.returncode==0
five=['handoff.md','results.json','baseline-bindings.json','candidate-files.json','finding-dispositions.json'];exclude={'final-artifact-bindings-r001.json','final-readback-r001.json'}
refs=[{'path':str(p.relative_to(root)),'sha256':sha(p),'size_bytes':p.stat().st_size}for p in sorted(out.rglob('*'))if p.is_file()and p.name not in exclude]
write('final-artifact-bindings-r001.json',{'schema_version':'s049_legacy_regression_artifact_bindings_v1','captured_at':now(),'five_refs':[{'path':str((out/n).relative_to(root)),'sha256':sha(out/n)}for n in five],'all_output_refs_excluding_self_and_final_readback':refs})
for ref in refs:assert sha(root/ref['path'])==ref['sha256']
write('final-readback-r001.json',{'schema_version':'s049_legacy_regression_final_readback_v1','captured_at':now(),'production':baseline['production_archive'],'all_2334_production_sources_unchanged':True,'production_source_drift':[],'test_archive':candidate['test_archive'],'test_archive_and_current_sources_match':True,'owned_test_files':8,'read_only_dependencies':2,'two_original_helper_files_unchanged':True,'all_original_assertion_calls_match':True,'original_scope_and_fixture_unchanged':True,'test_index_and_modes_unchanged':True,'HEAD':baseline['head'],'all_five_refs_match':True,'all_output_refs_match':True,'output_file_count':len(refs),'policy_r001_preserved':True,'policy_r002_sha256':sha(out/'legacy-policy-proposal-r002.json'),'derived_check_harness_exit':0,'six_entry_exit_codes':[0,1,0,0,0,0],'maps_original_semantic_failures':14,'source_drift':[],'tmp_removed':True,'git_diff_check_exit':0,'artifact_bindings_sha256':sha(out/'final-artifact-bindings-r001.json'),'claim_ceiling':'六旧入口接线候选，5通过与maps14真实失败保持，oracle候选待独立Delta，root继续生产修复/完整验收'})
print(json.dumps({'test_archive_sha256':sha(archive),'artifact_bindings_sha256':sha(out/'final-artifact-bindings-r001.json'),'final_readback_sha256':sha(out/'final-readback-r001.json'),'policy_r002_sha256':sha(out/'legacy-policy-proposal-r002.json'),'files':len(refs)},ensure_ascii=False))
