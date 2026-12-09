from pathlib import Path
import json,tarfile,tempfile,hashlib,subprocess,datetime,os,signal
root=Path('/Users/xiaomei/Documents/projects/dataease')
base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
out=Path(__file__).resolve().parent
sha=lambda data:hashlib.sha256(data).hexdigest()
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
def write(name,value):
 (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def ref(path):
 return {'path':str(path.relative_to(root)),'sha256':sha(path.read_bytes())}
archives=[
 {'path':str((base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz').relative_to(root)),'sha256':'003bba8306de72777125355f80445ff04e00ae4c1f852258a79fb9fcc99bcf32'},
 json.loads((out/'candidate-files.json').read_text())['production_archive'],
 {'path':str((base/'lifecycle-observer-output-r001/lifecycle-observer-tests-r009.tar.gz').relative_to(root)),'sha256':'928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3'},
 {'path':str((base/'legacy-regression-output-r001/legacy-regression-tests-r001.tar.gz').relative_to(root)),'sha256':'c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172'}
]
commands=[('legacy-dot',['node','tests/filter-copy-mvp-maps/check-dot-loaded-r001.mjs']),('legacy-paste',['node','tests/filter-copy-mvp-paste/check.mjs']),('legacy-renderers',['node','tests/filter-copy-mvp-renderers/check.mjs']),('legacy-tooltip',['node','tests/filter-copy-mvp-tooltip/check.mjs']),('legacy-component',['node','tests/g2-render-ownership/component-check.mjs']),('metadata-six-controls',['node',str(out/'metadata-handle-controls-r001.mjs')])]
cases=['S049-PREP-METADATA-GETTER','S049-PREP-METADATA-KIND','S049-POSITIVE-G2','S049-POSITIVE-L7','S049-POSITIVE-L7PLOT','S049-OWNER-FOREIGN-EDIT','S049-POST-ADOPT-ERRORS','S049-LIFECYCLE-TARGET-SWITCH','S049-LIFECYCLE-UNMOUNT','S049-LIFECYCLE-OUT-OF-ORDER','S049-LIFECYCLE-TYPE-SWITCH']
commands += [(case,['node','tests/quality/s049-paste-reliability/check.mjs','--case',case])for case in cases]
traces=['S049-RESOURCE-G2-OWNED/instance-destroy/line/handle-then-unmount','S049-RESOURCE-G2-OWNED/instance-destroy/line/unmount-then-handle','S049-RESOURCE-G2-OWNED/g2-timer/line/handle-then-unmount','S049-RESOURCE-G2-OWNED/g2-timer/line/unmount-then-handle','S049-RESOURCE-G2-LEGACY/g2-timer/bar/handle-then-unmount','S049-RESOURCE-MAP/map-schedule-500ms/map-flow-before-500ms/handle-then-unmount','S049-RESOURCE-MAP/map-schedule-500ms/map-flow-before-500ms/unmount-then-handle']
commands += [(f'resource-{index:02}',['node','tests/quality/s049-paste-reliability/check.mjs','--trace',trace])for index,trace in enumerate(traces,1)]

archives.append({'path':str((out/'map-refresh-tests-r002.tar.gz').relative_to(root)),'sha256':sha((out/'map-refresh-tests-r002.tar.gz').read_bytes())})
rows=[];drift=[];tmp=None
try:
 with tempfile.TemporaryDirectory(prefix='s049-map-refresh-affected-r008-')as directory:
  tmp=Path(directory);tree=tmp/'source';tree.mkdir();materialized={}
  (out/'tmp-location.txt').write_text(str(tmp)+'\n')
  for archive in archives:
   file=root/archive['path'];assert sha(file.read_bytes())==archive['sha256']
   with tarfile.open(file)as tar:
    for member in tar.getmembers():
     assert member.isfile() and not Path(member.name).is_absolute() and '..'not in Path(member.name).parts
     data=tar.extractfile(member).read();target=tree/member.name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);materialized[member.name]=sha(data)
  front=tree/'core/core-frontend';(front/'node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
  write('run-input.json',{'captured_at':now(),'archives':archives,'materialized_files':[{'path':p,'sha256':digest}for p,digest in sorted(materialized.items())],'commands':commands,'timeout_seconds':120,'stdout_limit_bytes':16777216,'dependencies':{'path':str(root/'core/core-frontend/node_modules'),'installed_only':True},'controls_script':ref(out/'metadata-handle-controls-r001.mjs')})
  for index,(name,argv)in enumerate(commands,1):
   stdout=out/f'{index:02}-{name}.stdout.log';stderr=out/f'{index:02}-{name}.stderr.log';started=now();reason=None
   with stdout.open('wb')as writer,stderr.open('wb')as errors:
    child=subprocess.Popen(argv,cwd=front,stdout=writer,stderr=errors,start_new_session=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
    try:code=child.wait(timeout=120)
    except subprocess.TimeoutExpired:reason='timeout';os.killpg(child.pid,signal.SIGKILL);code=child.wait()
   if stdout.stat().st_size>16777216:reason='stdout_limit'
   row={'name':name,'argv':argv,'cwd':str(front),'started_at':started,'finished_at':now(),'exit_code':code,'reason':reason,'stdout':ref(stdout),'stdout_bytes':stdout.stat().st_size,'stderr':ref(stderr),'stderr_bytes':stderr.stat().st_size}
   if name.startswith('S049-')or name.startswith('resource-'):
    try:
     report=json.loads(stdout.read_text());keys=['selected','executed','passed','business_red','structural_gaps','applicable_observation_gap_traces','policy_unobserved','policy_failures','execution_errors','source_drift','overall_verdict','frozen_registry_sha256','fixtures_sha256','test_source_fingerprint']
     row['report_summary']={key:report.get(key)for key in keys};row['trace_ids']=[r['id']for r in report['results']]
    except Exception as error:row['report_parse_error']=str(error)
   rows.append(row);write('run-progress.json',rows)
  drift=[p for p,digest in materialized.items()if sha((tree/p).read_bytes())!=digest]
finally:
 write('run-results.json',{'finished_at':now(),'rows':rows,'source_drift':drift,'read_set_count':len(materialized),'tmp':str(tmp),'tmp_removed':tmp is not None and not tmp.exists(),'archives':archives})
print(json.dumps([{'name':r['name'],'exit_code':r['exit_code'],'reason':r['reason'],'summary':r.get('report_summary')}for r in rows],ensure_ascii=False))
