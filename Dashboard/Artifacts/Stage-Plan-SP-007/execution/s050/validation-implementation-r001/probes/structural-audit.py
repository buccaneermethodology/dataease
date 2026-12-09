import pathlib,json,hashlib,re,collections
root=pathlib.Path.cwd();p=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=p/'validation-implementation-r001/probes';H=lambda b:hashlib.sha256(b).hexdigest(); C=lambda x:H(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode());read=lambda n:json.loads((p/n).read_text());manifest=read('unified-candidate-r002/manifest.json');before=read('builder-before-r001/manifest.json');old={r['path']:root/r['snapshot'] for r in before['files'] if r['exists']};repair=read('copy-dependency-repair-before-r001/manifest.json');old[repair['path']]=root/repair['snapshot']
patch=(p/'unified-candidate-r002/candidate.patch').read_text().splitlines(keepends=True);i=0;audits=[]
while i<len(patch):
 assert patch[i].startswith('--- ');path=patch[i][4:].strip().split('/',1)[1];i+=1;assert patch[i].startswith('+++ ');i+=1
 original=old[path].read_text().splitlines(keepends=True) if path in old else [];pos=0;result=[]
 while i<len(patch) and not patch[i].startswith('--- '):
  m=re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@',patch[i]);assert m,(path,patch[i]);start=int(m[1]);n=int(m[2] or 1);loc=start-1 if n else start;result.extend(original[pos:loc]);pos=loc;i+=1
  while i<len(patch) and not patch[i].startswith(('@@ ','--- ')):
   line=patch[i];i+=1
   if line.startswith('\\'):continue
   if line[0] in ' -':assert original[pos]==line[1:],(path,pos);pos+=1
   if line[0] in ' +':result.append(line[1:])
 result.extend(original[pos:]);actual=''.join(result).encode();assert actual==(root/path).read_bytes(),path
 r=next(x for x in manifest['files'] if x['path']==path);assert H(actual)==r['sha256'];assert not r['before_exists'] or H(old[path].read_bytes())==r['before_sha256'];audits.append({'path':path,'complete_patch_applies':True,'before_sha256':r['before_sha256'],'after_sha256':r['sha256']})
assert len(audits)==22
spec=read('cases-r002.json');oldfx=read('design-output-r001/fixtures-r001.json');newfx=read('design-output-r002/fixtures-compatibility-r002.json');ids=[r['id'] for k in ['cases','compatibility_cases','tool_cases','integration_cases','async_traces','controls'] for r in spec[k]];assert len(ids)==len(set(ids))==290
for group,fixtures in [('cases',oldfx),('compatibility_cases',newfx)]:
 for case in spec[group]:
  fx=next(f for f in fixtures['fixtures'] if f['id']==case['fixture_id']);assert C(fx)==case['fixture_sha256'],case['id']
rebuild=json.loads((out/'s050-query-rebuild-check.mjs.stdout').read_text());obs=json.loads((out/'s050-query-observation-check.mjs.stdout').read_text());observed=[r['id'] for r in rebuild['tools']]+[r['id'] for run in rebuild['runs'] for r in run['report']['results']]+[r['id'] for r in obs['results']]+[r['id'] for r in obs['controls']];assert set(observed)==set(ids) and len(observed)==290
for r in obs['results']:
 if r['actual']['domain']!='model-only':
  q=r['actual']['cleanup'];assert q['descriptors_restored'] and q['temp_removed'] and not q['cleanup_errors']
assert sum(len(c['witnesses']) for c in obs['controls'])==8
replay=read('unified-candidate-r002/replay-manifest.json');deps=replay['prepared_dependencies'];jar=deps['backend_runtime_jar'];assert H(pathlib.Path(jar['path']).read_bytes())==jar['sha256'];classes=deps['backend_support_classes'];assert len(classes['classes'])==598
for r in classes['classes']:assert H((pathlib.Path(classes['path'])/r['path']).read_bytes())==r['sha256']
contracts={}
trace=read('source-trace-r002.json')
for r in trace['original_regression_fixtures']:assert H((root/r['fixture']).read_bytes())==r['sha256'];contracts[r['module']]=r['sha256']
result={'patch_lines':len(patch),'files':audits,'case_ids':ids,'case_identity_count':290,'case_layers':{k:len(spec[k]) for k in ['cases','compatibility_cases','tool_cases','integration_cases','async_traces','controls']},'async_domains':dict(collections.Counter(t['domain'] for t in spec['async_traces'])),'observed_all_290_exactly_once':True,'control_witnesses':8,'fixture_object_canonical_digests_match':True,'backend_jar_sha256_verified':jar['sha256'],'backend_classes_verified':598,'backend_artifacts_delivered':False,'old_fixture_digests':contracts}
(out/'structural-audit.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ['files','case_ids','old_fixture_digests']}))
