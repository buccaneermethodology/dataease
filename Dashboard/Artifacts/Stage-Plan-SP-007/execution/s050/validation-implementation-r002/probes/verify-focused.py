import pathlib,json,hashlib,gzip,collections
out=pathlib.Path(__file__).resolve().parent;repo=out.parents[6];tree=out/'replay-tree';base=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(n):return json.loads((out/n).read_text())
spec=json.loads((base/'cases-r002.json').read_text());f=load('rebuild.stdout');o=load('observation.stdout');t=load('types.stdout');c=load('controls.stdout');r=load('s049-default.stdout')
ids=[x['id'] for x in f['tools']]
for run in f['runs']:
 print(run['name'],list(run['report']))
 rows=run['report'].get('results',run['report'].get('cases',[]))
 if not isinstance(rows,list):rows=[]
 ids.extend(x['id'] for x in rows)
ids.extend(x['id'] for x in o['results']);ids.extend(x['id'] for x in o['controls'])
expected=[x['id'] for k in ['cases','compatibility_cases','tool_cases','integration_cases','async_traces','controls'] for x in spec[k]]
assert len(ids)==len(set(ids))==290 and set(ids)==set(expected),(len(ids),set(expected)-set(ids))
assert collections.Counter(x['domain'] for x in spec['async_traces'])=={'intersection':9,'component-adapter':37,'model-only':14}
assert sum(len(x['witnesses']) for x in o['controls'])==8
assert t['positive']=='pass' and len(t['negative'])==6 and all(x['pass'] for x in t['negative'])
row=r['results'][0];assert r['total_registry']==733 and r['selected']==r['executed']==r['passed']==1 and r['source_drift']==[]
controls=row['observations']['s048_source_binding_controls'];assert controls['expected_count']==controls['executed']==controls['passed']==23
assert row['observations']['original_184_subtrace_count']==184
assert len(row['observations']['report']['results'])==39
assert controls['tested_helper']['sha256']==sha((tree/controls['tested_helper']['path']).read_bytes())
refs=r['test_source_refs']+row['source_refs']
for ref in refs:assert sha((tree/ref['path']).read_bytes())==ref['sha256'];assert not pathlib.PurePosixPath(ref['path']).is_absolute() and '..' not in pathlib.PurePosixPath(ref['path']).parts and 's049-source-binding-controls-' not in ref['path']
# Preserve altered bytes and map every weak runtime ref to a durable actual source.
(out/'invalid-s048-source.mjs').write_bytes((tree/'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs').read_bytes()+b'\n')
a=load('adversarial-summary.json');maps=[]
for mode in ['weak-unhooked','weak-hooked']:
 report=json.JSONDecoder().raw_decode(gzip.decompress((out/(mode+'.stdout.gz')).read_bytes()).decode())[0];rr=report['test_source_refs']+report['results'][0]['source_refs'];bound=[]
 for ref in rr:
  p=repo/ref['path']
  if ref['path'].endswith('/s048-source-binding.mjs'):p=out/'weak-helper.mjs'
  elif ref['path'].endswith('/s048-lifecycle-save/check.mjs'):p=out/'invalid-s048-source.mjs'
  elif mode=='weak-unhooked' and ref['path'].endswith('/s049-paste-reliability/check.mjs'):p=out/'unhooked-check.mjs'
  assert sha(p.read_bytes())==ref['sha256'],(mode,ref)
  bound.append({'runtime_path':ref['path'],'sha256':ref['sha256'],'durable_path':str(p.relative_to(repo))})
 maps.append({'mode':mode,'refs':bound})
(out/'mutation-runtime-bindings.json').write_text(json.dumps(maps,ensure_ascii=False,indent=2)+'\n')
summary={'stable_ids':ids,'count':len(ids),'all_ids_unique_and_match':True,'domains':{'intersection':9,'component-adapter':37,'model-only':14},'controls_identities':5,'controls_witnesses':8,'types_negative':6,'s049_selected':1,'original_S048_cases':39,'original_subtraces':184,'source_binding_controls':23,'source_refs_verified':len(refs),'persisted_mutation_refs_verified':True,'N01_preexisting_unchanged':all(x['preexisting'] for x in load('independent-domain.json')['rows'])}
(out/'focused-verification.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print({k:v for k,v in summary.items() if k!='stable_ids'})
