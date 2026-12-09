from pathlib import Path
import json,tarfile,hashlib,subprocess,datetime,difflib,io
root=Path('/Users/xiaomei/Documents/projects/dataease');out=Path(__file__).resolve().parent;base=out.parent
sha=lambda b:hashlib.sha256(b).hexdigest()
write=lambda name,obj:(out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
binding=json.loads((out/'baseline-bindings.json').read_text());baseline=json.loads((base/'production-baseline-r001.json').read_text())
allowed={r['path']for r in binding['sources']}
with tarfile.open(root/binding['production_archive']['path'])as tar:
 before={m.name:tar.extractfile(m).read()for m in tar.getmembers()if m.isfile()}
assert len(before)==2334
current={name:(root/name).read_bytes()for name in before}
changed=[name for name in before if before[name]!=current[name]]
assert len(changed)==4 and set(changed)<=allowed
for r in binding['old_twenty_five_artifacts']:assert sha((root/r['path']).read_bytes())==r['sha256']
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==binding['head']
for r in binding['sources']:
 assert subprocess.check_output(['git','ls-files','--stage','--',r['path']],cwd=root,text=True).strip()==r['index_entry']
 assert oct((root/r['path']).stat().st_mode&0o777)==r['mode']
rows=[{'path':name,'sha256':sha(current[name])}for name in sorted(current)]
fingerprint=sha(json.dumps(rows,sort_keys=True,separators=(',',':')).encode())
write('production-source-manifest-r005.json',{'schema_version':'s049_production_source_manifest_v1','source_count':len(rows),'files':rows,'fingerprint':fingerprint})
archive=out/'production-candidate-source-r005.tar.gz'
with tarfile.open(archive,'w:gz')as tar:
 for name in sorted(current):
  info=tarfile.TarInfo(name);info.size=len(current[name]);info.mode=(root/name).stat().st_mode&0o777;info.mtime=0;tar.addfile(info,io.BytesIO(current[name]))
def make_diff(old,new,names):
 return ''.join(''.join(difflib.unified_diff(old.get(n,b'').decode().splitlines(keepends=True),new[n].decode().splitlines(keepends=True),fromfile='a/'+n,tofile='b/'+n))for n in names if old.get(n,b'')!=new[n])
minimal=make_diff(before,current,sorted(changed));(out/'lifecycle-repair-r001.diff').write_text(minimal)
assert sha((root/baseline['archive']['path']).read_bytes())==baseline['archive']['sha256']
with tarfile.open(root/baseline['archive']['path'])as tar:
 goal_before={m.name:tar.extractfile(m).read()for m in tar.getmembers()if m.isfile()and m.name in current}
goal_paths=[r['path']for r in baseline['files']]
goal_changed=[n for n in goal_paths if goal_before.get(n,b'')!=current[n]]
full=make_diff(goal_before,current,goal_paths);(out/'candidate-full-r005.diff').write_text(full)
archive_ref={'path':str(archive.relative_to(root)),'sha256':sha(archive.read_bytes()),'source_count':len(rows),'fingerprint':fingerprint}
def ref(name):return {'path':str((out/name).relative_to(root)),'sha256':sha((out/name).read_bytes())}
write('candidate-files.json',{'schema_version':'s049_production_lifecycle_repair_candidate_v1','candidate_id':'SP007-S049-production-lifecycle-repair-r001','production_candidate_version':'r005','captured_at':now(),'write_paths_upper_bound':sorted(allowed),'changed_paths':len(changed),'unchanged_allowed_paths':sorted(allowed-set(changed)),'unchanged_other_production_sources':len(rows)-len(changed),'outside_production_write_scope':[],'files':[{'path':n,'before_sha256':sha(before[n]),'after_sha256':sha(current[n]),'git_index_unchanged':True,'mode':oct((root/n).stat().st_mode&0o777)}for n in changed],'production_archive':archive_ref,'source_manifest':ref('production-source-manifest-r005.json'),'minimal_diff':{**ref('lifecycle-repair-r001.diff'),'lines':len(minimal.splitlines())},'full_goal_diff':{**ref('candidate-full-r005.diff'),'lines':len(full.splitlines())},'original_goal_allowed_paths':len(goal_paths),'original_goal_changed_paths':len(goal_changed),'original_goal_changed_files':goal_changed,'claim_ceiling':'生产r005候选与有据自验，完整匹配运行、147槽核对及独立Validation由root继续'})
reg=json.loads((out/'regression-r001/results.json').read_text());regrefs=json.loads((out/'regression-r001/input.json').read_text())['production_sources'];assert {r['path']:r['sha256']for r in regrefs}=={r['path']:r['sha256']for r in rows}
write('regression-final-source-binding-r001.json',{'captured_at':now(),'archive':archive_ref,'runtime_input':'regression-r001/input.json','all_2334_runtime_source_hashes_match_archive':True,'sources_unchanged_since_runtime':True,'traces_executed':sum(r['selected']for r in reg['results']),'behavior_passed':sum(r['passed']for r in reg['results']),'execution_ok':sum(r['execution_ok']for r in reg['results']),'exit_codes':[r['exit_code']for r in reg['results']],'overall_limit':'U01所选52轨迹行为全部通过，5类vendor policy witness未在该选择中观察，CLI exit1保持。'})
print(json.dumps({'archive':archive_ref,'changed':changed,'goal_changed':len(goal_changed),'minimal_diff_lines':len(minimal.splitlines()),'full_diff_lines':len(full.splitlines())},ensure_ascii=False))
