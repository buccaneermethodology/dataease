import datetime,difflib,hashlib,json,os,shutil,subprocess,tempfile,time
from pathlib import Path
root=Path.cwd();base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'builder-copy-dependency-repair-r001';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();frontend=root/'core/core-frontend';before=json.loads((base/'copy-dependency-repair-before-r001/manifest.json').read_text());source=root/before['path'];old=(root/before['snapshot']).read_text();new=source.read_text();added="    'core/core-frontend/src/custom-component/filter-copy/query-json-data.ts',\n";assert new.replace(added,'')==old;assert new.count(added)==1
(out/'single-file.patch').write_text(''.join(difflib.unified_diff(old.splitlines(keepends=True),new.splitlines(keepends=True),fromfile='before/'+before['path'],tofile='candidate/'+before['path'])))
allruns=[]
def run(label,argv,cwd=frontend):
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.perf_counter();p=subprocess.run(argv,cwd=cwd,capture_output=True,text=True);duration=time.perf_counter()-clock;stdout=out/(label+'.stdout');stderr=out/(label+'.stderr');stdout.write_text(p.stdout);stderr.write_text(p.stderr);row={'label':label,'argv':argv,'cwd':str(cwd),'started_at':start,'elapsed_seconds':duration,'exit':p.returncode,'stdout':stdout.name,'stderr':stderr.name,'stdout_sha256':sha(stdout),'stderr_sha256':sha(stderr)};allruns.append(row);(out/'runs.json').write_text(json.dumps(allruns,ensure_ascii=False,indent=2)+'\n');print(json.dumps(row),flush=True);return p
# Same closure and same session entry; only the actual helper's availability differs.
probe=json.loads((base/'s048-copy-dependency-probe-r001/result.json').read_text());temp=Path(tempfile.mkdtemp(prefix='s050-copy-dependency-',dir=out));probe_runs=[]
try:
 for name in probe['copied_paths']:
  dest=temp/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/name,dest)
 (temp/'core/core-frontend/node_modules').symlink_to(frontend/'node_modules',target_is_directory=True)
 entry=temp/'core/core-frontend/tests/filter-copy-query-reference/query-single-select-session.test.ts'
 p=run('helper-absent',['node',str(entry)],temp/'core/core-frontend');assert p.returncode==1;assert 'Could not resolve "./query-json-data"' in p.stderr;probe_runs.append({'variant':'absent','exit':p.returncode,'execution_verdict':'error','behavior':'not_evaluated','fingerprint':'Could not resolve ./query-json-data'})
 name=probe['new_transitive_dependency'];shutil.copyfile(root/name,temp/name);assert sha(root/name)==sha(temp/name)
 p=run('helper-present',['node',str(entry)],temp/'core/core-frontend');assert p.returncode==0;assert 'Could not resolve' not in p.stderr;probe_runs.append({'variant':'present','exit':p.returncode,'execution_verdict':'ok','behavior':'pass','helper_sha256':sha(root/name)})
finally:shutil.rmtree(temp)
assert not temp.exists();(out/'same-chain-probe.json').write_text(json.dumps({'runs':probe_runs,'copied_paths':probe['copied_paths'],'added':probe['new_transitive_dependency'],'cleanup':{'temp':str(temp),'removed':True}},ensure_ascii=False,indent=2)+'\n')
tmp=Path(tempfile.gettempdir());existing={str(p) for pattern in ['.quality-s048-chain-*','s048-evolution-negative-*'] for p in tmp.glob(pattern)}
for label,argv in [('s048-quality-extension',['node','tests/quality/s048-lifecycle-save/check.mjs','--case','S048-QUALITY-EXTENSION']),('s048-all39',['node','tests/quality/s048-lifecycle-save/check.mjs']),('s050-rebuild',['node','tests/quality/s050-query-rebuild/check.mjs']),('s050-observation',['node','tests/quality/s050-query-observation/check.mjs']),('s050-types',['node','tests/quality/s050-query-types/check.mjs']),('runner',['node','tests/quality/check-runner.mjs'])]:
 p=run(label,argv);assert p.returncode==0,label
current={str(p) for pattern in ['.quality-s048-chain-*','s048-evolution-negative-*'] for p in tmp.glob(pattern)};assert current<=existing,current-existing
# Verify existing S048 witnesses, including nine evolution negatives and historical RED responsibility.
checks=[]
for label in ['s048-quality-extension','s048-all39']:
 report=json.loads((out/(label+'.stdout')).read_text());quality=next(r for r in report['results'] if r['id']=='S048-QUALITY-EXTENSION');assert quality['verdict']=='GREEN';sub=next(t for t in quality['observations']['subtraces'] if t['label']=='dependency-evolution-positive-and-negative');assert sub['normal']['exit']==0;assert sub['normal']['case_count']==40;assert sub['normal']['creation_regression']['status']==0;assert len(sub['trials'])==9 and all(t['exit']!=0 for t in sub['trials']);assert sub['historical_red_mapping_rejected'] is True
 if label=='s048-all39':assert report['denominator']==39 and len(report['results'])==39 and all(r['verdict']=='GREEN' for r in report['results'])
 checks.append({'label':label,'case_count':len(report['results']),'nine_evolution_negatives':[{'fault':t['fault'],'exit':t['exit']} for t in sub['trials']],'historical_red_mapping_rejected':True})
(out/'s048-readback.json').write_text(json.dumps({'checks':checks,'new_s048_temp_paths_after_runs':sorted(current-existing),'cleanup':True},ensure_ascii=False,indent=2)+'\n')
p=run('format',['./node_modules/.bin/prettier','--check','tests/quality/s048-lifecycle-save/check.mjs']);assert p.returncode==0
# Parent's entire prior candidate stays at its fixed bytes; old frozen refs stay at card hashes.
parent=json.loads((base/'builder-output-r001/candidate-manifest.json').read_text());preserved=[]
for row in parent['files']:
 assert sha(root/row['path'])==row['sha256'];preserved.append(row)
card=json.loads((base/'copy-dependency-repair-package-r001/card.json').read_text());protected=[]
for row in card['base_context_refs']:
 if row['path']==before['path']:continue
 assert sha(root/row['path'])==row['sha256'];protected.append(row)
assert sha(root/before['snapshot'])==before['sha256'];assert source.read_text().replace(added,'')==old
(out/'preservation.json').write_text(json.dumps({'parent_candidate_files':preserved,'protected_card_refs':protected,'before_snapshot_sha256':sha(root/before['snapshot']),'after_source_sha256':sha(source),'only_added_one_dependency_line':True,'assertions_fixture_oracle_unchanged':True},ensure_ascii=False,indent=2)+'\n');print(json.dumps({'all_passed':True,'runs':len(allruns),'source_sha256':sha(source),'parent21_preserved':len(preserved)}),flush=True)
