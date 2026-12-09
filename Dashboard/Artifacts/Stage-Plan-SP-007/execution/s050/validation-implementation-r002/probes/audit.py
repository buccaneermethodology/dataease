import json,pathlib,hashlib,tarfile,re,subprocess
root=pathlib.Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'validation-implementation-r002/probes'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads((root/p).read_text())
def checkref(ref):
 p=root/ref['path']; b=p.read_bytes();assert sha(b)==ref['sha256'],str(p);return {'path':ref['path'],'sha256':sha(b),'bytes':len(b)}
m=load(str((base/'unified-candidate-r003/manifest.json').relative_to(root)))
records=[]
for f in m['files']:
 b=(root/f['path']).read_bytes();assert sha(b)==f['sha256'];assert b==(root/f['after_snapshot']).read_bytes()
 if f['before_exists']:assert sha((root/f['before_snapshot']).read_bytes())==f['before_sha256']
 records.append({'path':f['path'],'sha256':sha(b),'bytes':len(b),'read_mode':'candidate_full_diff_and_source'})
patch=(root/m['diff']['path']).read_text().splitlines(keepends=True); i=0; rebuilt=[]
while i<len(patch):
 assert patch[i].startswith('--- ');oldname=patch[i][4:].strip();newname=patch[i+1][4:].strip();i+=2
 filename=newname.removeprefix('b/');f=next(x for x in m['files'] if x['path']==filename)
 before=(root/f['before_snapshot']).read_text().splitlines(keepends=True) if f['before_exists'] else []
 result=[];pos=0
 while i<len(patch) and patch[i].startswith('@@'):
  match=re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@',patch[i]);assert match
  start,count,newstart,newcount=match.groups();start=int(start);count=int(count or 1);newcount=int(newcount or 1);offset=start-1 if count else start
  result.extend(before[pos:offset]);pos=offset;i+=1;oldcount=0;addedcount=0
  while i<len(patch) and not patch[i].startswith(('@@','--- ')):
   l=patch[i];i+=1
   if l.startswith('\\ No newline'):raise AssertionError('unsupported no newline')
   if l[0] in ' -':assert before[pos]==l[1:],(filename,pos);pos+=1;oldcount+=1
   if l[0] in ' +':result.append(l[1:]);addedcount+=1
  assert (oldcount,addedcount)==(count,newcount)
 result.extend(before[pos:]);assert ''.join(result).encode()==(root/f['after_snapshot']).read_bytes(),filename;rebuilt.append(filename)
assert len(rebuilt)==26
for k in ['diff','replay_archive','replay_manifest']:records.append(checkref(m[k]))
for name in ['builder-output-r001/candidate-manifest.json','builder-copy-dependency-repair-r001/candidate-manifest.json','source-binding-builder-output-r001/candidate-manifest.json']:
 cm=json.loads((base/name).read_text())
 for ref in cm.get('evidence',[]):records.append(checkref(ref))
rm=load(m['replay_manifest']['path']);archive=root/m['replay_archive']['path'];tree=out/'replay-tree';assert not tree.exists();tree.mkdir()
with tarfile.open(archive) as tar:
 members=tar.getmembers();assert len(members)==2581;names=[x.name for x in members];assert len(set(names))==len(names)
 assert set(names)=={f['path'] for f in rm['files']}
 for member in members:
  p=pathlib.PurePosixPath(member.name);assert member.isfile() and not p.is_absolute() and '..' not in p.parts
  data=tar.extractfile(member).read();f=next(x for x in rm['files'] if x['path']==member.name)
  assert sha(data)==f['sha256'] and len(data)==f['bytes'];assert (root/member.name).read_bytes()==data
  target=tree/member.name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
  records.append({'path':member.name,'sha256':sha(data),'bytes':len(data),'read_mode':'archive_and_current_byte_inventory'})
deps=rm['prepared_dependencies'];assert subprocess.check_output(['node','--version'],text=True).strip()==deps['node']
for package,version in deps['package_versions'].items():assert json.loads((root/'core/core-frontend/node_modules'/package/'package.json').read_text())['version']==version
runtime=deps['backend_runtime_jar'];assert sha(pathlib.Path(runtime['path']).read_bytes())==runtime['sha256']
classes=deps['backend_support_classes'];assert len(classes['classes'])==classes['class_count']==598
for row in classes['classes']:assert sha((pathlib.Path(classes['path'])/row['path']).read_bytes())==row['sha256']
(tree/'core/core-frontend/node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
# All canonical card refs and former semantic read set are refreshed as source bytes.
card=load(str((base/'validation-package-r002/card.json').relative_to(root)))
for ref in card['base_context_refs']: records.append(checkref(ref))
previous=load(str((base/'validation-implementation-r001/read-manifest-r001.json').relative_to(root)))
prior=[]
for ref in previous['records']:
 if ref.get('read_mode')=='archive_and_current_source_byte_inventory':continue
 p=root/ref['path']
 if p.is_file():prior.append({'path':ref['path'],'sha256':sha(p.read_bytes()),'bytes':p.stat().st_size,'prior_sha256':ref['sha256'],'changed':sha(p.read_bytes())!=ref['sha256']})
(out/'read-inventory.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
summary={'candidate_files':26,'patch_files_rebuilt':len(rebuilt),'archive_members':2581,'archive_safe':True,'candidate_all_match':True,'archive_current_all_match':True,'checked_builder_refs':m['checked_builder_refs'],'card_refs':len(card['base_context_refs']),'dependencies_match':True,'backend_classes_verified':598,'prior_semantic_sources_refreshed':prior,'tree':str(tree)}
(out/'structural-audit.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k!='prior_semantic_sources_refreshed'}));print('prior_refresh',len(prior),'changed',[r['path'] for r in prior if r['changed']])
