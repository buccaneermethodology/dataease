import pathlib,json,hashlib,tarfile,os,subprocess
root=pathlib.Path.cwd(); p=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'; out=p/'validation-implementation-r001'; sha=lambda b:hashlib.sha256(b).hexdigest(); records=[]
def check(path,expected=None):
 q=root/path; b=q.read_bytes(); actual=sha(b); records.append({'path':str(path),'sha256':actual,'bytes':len(b),'digest_matches':expected is None or actual==expected}); assert expected is None or actual==expected,(path,expected,actual)
 return b
card=json.loads(check(p/'validation-package-r001/card.json'))
for ref in card['base_context_refs']:check(ref['path'],ref['sha256'])
manifest=json.loads(check(p/'unified-candidate-r002/manifest.json'))
for f in manifest['files']:
 b=check(f['path'],f['sha256']);assert b==check(f['after_snapshot'],f['sha256'])
replay=json.loads(check(p/'unified-candidate-r002/replay-manifest.json')); archive=p/'unified-candidate-r002/replay-source.tar.gz';check(archive,replay['archive']['sha256']);tree=out/'probes/replay-tree';tree.mkdir()
with tarfile.open(archive) as t:
 members=t.getmembers();assert len({m.name for m in members})==len(members)
 for m in members:
  assert not pathlib.PurePosixPath(m.name).is_absolute() and '..' not in pathlib.PurePosixPath(m.name).parts
  assert m.isfile() or m.isdir(),('LINK_OR_SPECIAL',m.name)
 t.extractall(tree,filter='data')
for f in replay['files']:
 b=check(f['path'],f['sha256']); assert (tree/f['path']).read_bytes()==b
files=[m for m in members if m.isfile()];assert len(files)==len(replay['files'])==2568
nm=root/'core/core-frontend/node_modules';versions={}
for name,version in replay['prepared_dependencies']['package_versions'].items():
 versions[name]=json.loads(check(nm/name/'package.json'))['version'];assert versions[name]==version
os.symlink(nm,tree/'core/core-frontend/node_modules',target_is_directory=True)
backend=replay['prepared_dependencies']['backend_runtime_jar'];check(backend['path'],backend['sha256'])
classes=replay['prepared_dependencies']['backend_support_classes']
for f in classes['classes']:check(pathlib.Path(classes['path'])/f['path'],f['sha256'])
cases=json.loads(check(p/'cases-r002.json')); ids=[]
for key in ['cases','compatibility_cases','integration_cases','tool_cases','async_traces','controls']:ids += [x['id'] for x in cases[key]]
assert len(ids)==len(set(ids))==290
(out/'probes/audit.json').write_text(json.dumps({'verdict':'pass','candidate_files':len(manifest['files']),'replay_files':len(files),'archive_safe':True,'node':subprocess.check_output(['node','--version'],text=True).strip(),'packages':versions,'backend_classes':len(classes['classes']),'case_ids':ids,'records':records},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'candidate_files':len(manifest['files']),'replay_files':len(files),'case_ids':len(ids),'backend_classes':len(classes['classes']),'verdict':'pass'}))
