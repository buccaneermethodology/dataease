import datetime,hashlib,json,subprocess,sys,time
from pathlib import Path
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-builder-output-r001';mode=sys.argv[1];tree=root if mode=='current' else out/'replay-tree';frontend=tree/'core/core-frontend';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();runs=[]
entries=[('controls',['node','tests/quality/s049-paste-reliability/check-s048-source-binding.mjs']),('s049-real-cli',['node','tests/quality/s049-paste-reliability/check.mjs','--case','S049-REGRESSION-S048','--trace','S049-REGRESSION-S048/default']),('s048-original',['node','tests/quality/s048-lifecycle-save/check.mjs','--case','S048-QUALITY-EXTENSION']),('s050-rebuild',['node','tests/quality/s050-query-rebuild/check.mjs']),('s050-observation',['node','tests/quality/s050-query-observation/check.mjs']),('s050-types',['node','tests/quality/s050-query-types/check.mjs']),('runner',['node','tests/quality/check-runner.mjs'])]
checks=[]
for label,argv in entries:
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();tick=time.perf_counter();p=subprocess.run(argv,cwd=frontend,capture_output=True,text=True);elapsed=time.perf_counter()-tick;stdout=out/(mode+'-'+label+'.stdout');stderr=out/(mode+'-'+label+'.stderr');stdout.write_text(p.stdout);stderr.write_text(p.stderr);r={'tree':mode,'label':label,'argv':argv,'cwd':str(frontend),'started_at':start,'elapsed_seconds':elapsed,'exit':p.returncode,'stdout':stdout.name,'stderr':stderr.name,'stdout_sha256':sha(stdout),'stderr_sha256':sha(stderr)};runs.append(r);(out/(mode+'-runs.json')).write_text(json.dumps(runs,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r),flush=True);assert p.returncode==0,p.stderr[-4000:]
 d=json.loads(p.stdout)
 if label=='controls':assert d['executed']==d['passed']==23
 if label=='s049-real-cli':
  assert d['total_registry']==733 and d['selected']==1 and d['executed']==1 and d['passed']==1;assert d['source_drift']==[];row=d['results'][0];control=row['observations']['s048_source_binding_controls'];binding=row['observations']['s048_source_binding'];child=row['observations']['report'];assert control['executed']==control['passed']==23;assert control['tested_helper']['sha256']==sha(frontend/'tests/quality/s049-paste-reliability/s048-source-binding.mjs');assert control['cleanup']['temp_removed'];assert len(child['results'])==39 and sum(len(c['observations']['subtraces']) for c in child['results'])==184;assert binding['parent_source']['sha256']=='77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09';assert binding['executed_source']['sha256']=='e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc';evo=next(s for c in child['results'] if c['id']=='S048-QUALITY-EXTENSION' for s in c['observations']['subtraces'] if s['label']=='dependency-evolution-positive-and-negative');assert len(evo['trials'])==9 and all(t['exit']!=0 for t in evo['trials']);assert evo['historical_red_mapping_rejected']
  for ref in row['source_refs']:
   assert not Path(ref['path']).is_absolute() and '..' not in Path(ref['path']).parts;assert 's049-source-binding-controls-' not in ref['path'];assert sha(tree/ref['path'])==ref['sha256']
  checks.append({'healthy_default':True,'controls':23,'original_cases':39,'original_subtraces':184,'evolution_negatives':9,'actual_refs':len(row['source_refs']),'all_actual_refs_match':True,'binding':binding,'source_drift':d['source_drift']})
 if label=='s048-original':assert d['results'][0]['verdict']=='GREEN'
 if label=='s050-rebuild':assert d['passed']==225
 if label=='s050-observation':assert d['passed']==60 and len(d['controls'])==5
 if label=='s050-types':assert d['positive']=='pass' and len(d['negative'])==6
 if label=='runner':assert d['s050']['current']==57 and d['s050']['previous']==54
(out/(mode+'-readback.json')).write_text(json.dumps({'runs':len(runs),'checks':checks,'pass':True},ensure_ascii=False,indent=2)+'\n')
