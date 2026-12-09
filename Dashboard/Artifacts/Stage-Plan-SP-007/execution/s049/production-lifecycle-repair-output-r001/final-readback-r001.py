from pathlib import Path
import json,hashlib,tarfile,subprocess,datetime
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent;base=out.parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
write=lambda n,o:(out/n).write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
binding=json.loads((out/'baseline-bindings.json').read_text());candidate=json.loads((out/'candidate-files.json').read_text());manifest=json.loads((root/candidate['source_manifest']['path']).read_text())
archive=root/candidate['production_archive']['path'];assert sha(archive)==candidate['production_archive']['sha256']
with tarfile.open(archive)as tar:
 archived={m.name:hashlib.sha256(tar.extractfile(m).read()).hexdigest()for m in tar.getmembers()if m.isfile()}
assert len(archived)==2334
assert archived=={r['path']:r['sha256']for r in manifest['files']}
assert all(sha(root/p)==h for p,h in archived.items())
assert manifest['fingerprint']==hashlib.sha256(json.dumps(manifest['files'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
for r in binding['old_twenty_five_artifacts']:assert sha(root/r['path'])==r['sha256']
old_archives=[('production-output-r001/production-candidate-source-r001.tar.gz','ddac9fa8f4d8bb89dc69f6f888c2188d8ba1fd699f6f0c09e5f32a6d3c1a2053'),('production-repair-output-r001/production-candidate-source-r002.tar.gz','45c73318c43dfcd57afe5e9ff97ba3f1807b8821213510732b896174d4c2d3dc'),('production-vendor-repair-output-r001/production-candidate-source-r003.tar.gz','4eceb37f4672c4b026217b937ff67be59d93cb6c479794d6dabb06853e98896d'),('production-residual-repair-output-r001/production-candidate-source-r004.tar.gz','1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e'),('production-lifecycle-repair-output-r001/production-candidate-source-r005.tar.gz','d4c44acdf64360a2710052453ecac5476f27f8896d7f4639706a99382b599e22')]
for p,h in old_archives:assert sha(base/p)==h
for r in binding['sources']:
 assert subprocess.check_output(['git','ls-files','--stage','--',r['path']],cwd=root,text=True).strip()==r['index_entry']
 assert oct((root/r['path']).stat().st_mode&0o777)==r['mode']
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==binding['head']
# 实际自验 source ref 与最终候选保持同源。
checks=json.loads((out/'final-checks-r004.json').read_text())
for r in checks['production_source_bindings']:assert archived[r['path']]==r['sha256']
controls=json.loads((out/'lifecycle-controls-r001.json').read_text())
for r in controls['sources']:assert sha(root/'core/core-frontend'/r['path'])==r['sha256']
ret=json.loads((out/'retirement-selfcheck-bindings-r001.json').read_text())
for r in ret['sources']:assert sha(Path(r['path']))==r['sha256']
assert len(controls['checks'])==38
compat=json.loads((out/'g2-compatibility-controls-r001.json').read_text())
for r in compat['sources']:assert sha(root/'core/core-frontend'/r['path'])==r['sha256']
assert len(compat['checks'])==8
reg=json.loads((out/'regression-r004/input.json').read_text())
assert {r['path']:r['sha256']for r in reg['production_sources']}==archived
five=['handoff.md','results.json','baseline-bindings.json','candidate-files.json','finding-dispositions.json']
exclude={'final-artifact-bindings-r001.json','final-readback-r001.json'}
files=[{'path':str(p.relative_to(root)),'sha256':sha(p),'size_bytes':p.stat().st_size}for p in sorted(out.rglob('*'))if p.is_file()and p.name not in exclude]
write('final-artifact-bindings-r001.json',{'schema_version':'s049_production_residual_artifact_bindings_v1','captured_at':now(),'five_refs':[{'path':str((out/n).relative_to(root)),'sha256':sha(out/n)}for n in five],'all_output_files_excluding_self_and_final_readback':files})
refs=json.loads((out/'final-artifact-bindings-r001.json').read_text())
for r in refs['five_refs']+refs['all_output_files_excluding_self_and_final_readback']:assert sha(root/r['path'])==r['sha256']
r=subprocess.run(['git','diff','--check','--']+candidate['original_goal_changed_files'],cwd=root,capture_output=True,text=True);assert r.returncode==0 and not r.stdout and not r.stderr
write('final-readback-r001.json',{'schema_version':'s049_production_residual_final_readback_v1','captured_at':now(),'production_archive':candidate['production_archive'],'source_count':2334,'archive_and_worktree_match':True,'source_drift':[],'changed_production_paths':candidate['changed_paths'],'unchanged_other_production_sources':2334-candidate['changed_paths'],'original_goal_changed_paths':22,'new_five_refs_match':True,'all_output_file_count':len(files),'all_output_refs_match':True,'old_twenty_five_refs_match':True,'old_archives':[{'path':str((base/p).relative_to(root)),'sha256':h,'match':True}for p,h in old_archives],'head':binding['head'],'index_and_modes_match':True,'all_runtime_source_refs_match':True,'regression_all_2334_sources_match':True,'git_diff_check_exit_code':r.returncode,'artifact_bindings_sha256':sha(out/'final-artifact-bindings-r001.json'),'claim_ceiling':'生产生命周期与自验候选交接，root继续完整匹配运行和独立Validation，原关闭集合保持'})
print(json.dumps({'archive_sha256':sha(archive),'artifact_bindings_sha256':sha(out/'final-artifact-bindings-r001.json'),'final_readback_sha256':sha(out/'final-readback-r001.json'),'source_count':2334,'changed':candidate['changed_paths'],'output_files':len(files)},ensure_ascii=False))
