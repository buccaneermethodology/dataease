import argparse, datetime, hashlib, json, os, signal, shutil, subprocess, tarfile, tempfile
from pathlib import Path
p = argparse.ArgumentParser(); p.add_argument('label'); p.add_argument('--bad-component-report',action='store_true'); p.add_argument('--entry', action='append', default=[]); args = p.parse_args()
repo = Path.cwd().resolve(); base = repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'; output = base/'test-c2-component-report-repair-output-r001'/args.label
output.mkdir(exist_ok=False)
sha = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
archives = [
 (base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz', '003bba8306de72777125355f80445ff04e00ae4c1f852258a79fb9fcc99bcf32'),
 (base/'production-map-refresh-repair-output-r001/production-candidate-source-r008.tar.gz', 'cf676ed5363748065f03e2acd051c90e28bf63349b9718b038d4cfa0d0482133'),
 (base/'lifecycle-observer-output-r001/lifecycle-observer-tests-r009.tar.gz', '928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3'),
 (base/'legacy-regression-output-r001/legacy-regression-tests-r001.tar.gz', 'c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172'),
 (base/'production-map-refresh-repair-output-r001/map-refresh-tests-r003.tar.gz','d790b62e12a90eb56d10ec4379b0485b70111dea2ba16e0e6288943c9eceee5a'),
 (base/'legacy-oracle-adapter-output-r001/final-r002/test-snapshot.tar.gz','a71137ee4fa67f3a735b3659b0e9ad6bcb7c85ff9428ef6c0a48fd198055f416'),
 (base/'test-c2-r008-adapter-output-r001/final-r001/test-snapshot.tar.gz','95d00136bb7c2b9cd20ace2328a7a89bef857d2c9cc502ca1a1cc5f949955178')]
for archive, digest in archives: assert sha(archive) == digest
baseline=json.loads((repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-c2-component-report-repair-output-r001/baseline-bindings.json').read_text())
files=[repo/name for name in baseline['original14']]
snapshot = output/'test-snapshot.tar.gz'; refs = [{'path':str(file.relative_to(repo)), 'sha256':sha(file)} for file in files]
with tarfile.open(snapshot, 'w:gz') as tar:
 for file in files: tar.add(file, arcname=str(file.relative_to(repo)), recursive=False)
selected = args.entry or ['tests/g2-render-ownership/check.mjs', 'tests/g2-render-ownership/reentrant-replace-check.mjs', 'tests/g2-render-ownership/component-check.mjs']
temporary = Path(tempfile.mkdtemp(prefix='s049-c2-component-')).resolve(); tree = temporary/'source'; tree.mkdir()
result = {'started_at':datetime.datetime.now(datetime.timezone.utc).isoformat(), 'archives':[{'path':str(a.relative_to(repo)),'sha256':digest} for a,digest in archives], 'snapshot':{'path':str(snapshot.relative_to(repo)),'sha256':sha(snapshot)}, 'tests':refs, 'rows':[], 'source_drift':[]}
def extract(archive):
 with tarfile.open(archive) as tar:
  for member in tar.getmembers():
   assert member.isfile() and not Path(member.name).is_absolute() and '..' not in Path(member.name).parts
   target = tree/member.name; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(tar.extractfile(member).read())
try:
 for archive,digest in archives: extract(archive)
 extract(snapshot)
 policy_path=Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/legacy-policy-candidate-r003.json')
 assert sha(repo/policy_path)=='d4faab5574a383bbf6ada9ada19396466a64d21fda61c0f782e5be2491c77721'
 (tree/policy_path).parent.mkdir(parents=True,exist_ok=True)
 (tree/policy_path).write_bytes((repo/policy_path).read_bytes())
 result['frozen_policy_input']={'path':str(policy_path),'sha256':sha(repo/policy_path)}
 result['supplementary_test_inputs']=[]
 for directory,names in [('test-c2-r008-adapter-output-r001',['adapter-controls-r001.mjs','targeted-resources-r001.mjs']),('test-c2-component-report-repair-output-r001',['component-controls-r001.mjs'])]:
  for name in names:
   relative=Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049')/directory/name
   if (repo/relative).is_file():
    (tree/relative).parent.mkdir(parents=True,exist_ok=True)
    (tree/relative).write_bytes((repo/relative).read_bytes())
    result['supplementary_test_inputs'].append({'path':str(relative),'sha256':sha(repo/relative)})
 for row in refs: assert sha(tree/row['path']) == row['sha256']
 with tarfile.open(archives[1][0]) as tar:
  production = [{'path':member.name,'sha256':hashlib.sha256(tar.extractfile(member).read()).hexdigest()} for member in tar.getmembers()]
 assert len(production) == 2334
 for row in production: assert sha(tree/row['path']) == row['sha256']
 if args.bad_component_report:
  finding=json.loads((repo/base/'validation-implementation-r002/blocker-F01-r001.json').read_text())['minimal_reproduction']
  mutation=finding['single_exact_mutation'];target=tree/finding['mutation_path'];original=target.read_text()
  assert sha(target)==finding['production_original_sha256']
  assert original.count(mutation['find'])==1
  target.write_text(original.replace(mutation['find'],mutation['replace']))
  assert sha(target)==finding['mutated_source_sha256']
  result['controlled_mutation']={**mutation,'path':finding['mutation_path'],'original_sha256':finding['production_original_sha256'],'mutated_sha256':sha(target),'layer':'仅自有隔离树单处生产坏实现变异'}
 front = tree/'core/core-frontend'; (front/'node_modules').symlink_to(repo/'core/core-frontend/node_modules',target_is_directory=True)
 before = {str(file.relative_to(tree)):sha(file) for file in tree.rglob('*') if file.is_file() and not file.is_symlink()}
 (output/'input.json').write_text(json.dumps({**result,'production_sources':production,'selected':selected,'source_file_count':len(before),'source_read_set_before':before,'timeout_seconds':300,'stdout_limit_bytes':67108864},ensure_ascii=False,indent=2)+'\n')
 for index,entry in enumerate(selected,1):
  argv = ['node', *entry.split(' ')]; stdout = output/f'{index:02d}.stdout.log'; stderr = output/f'{index:02d}.stderr.log'; reason = None
  with stdout.open('wb') as writer, stderr.open('wb') as errors:
   child = subprocess.Popen(argv,cwd=front,stdout=writer,stderr=errors,start_new_session=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
   try: code = child.wait(timeout=300)
   except subprocess.TimeoutExpired: os.killpg(child.pid,signal.SIGKILL); code=child.wait(); reason='timeout'
  if stdout.stat().st_size > 67108864: reason='stdout_limit'
  row={'argv':argv,'exit':code,'reason':reason,'stdout':str(stdout.relative_to(repo)),'stdout_sha256':sha(stdout),'stderr':str(stderr.relative_to(repo)),'stderr_sha256':sha(stderr)}; result['rows'].append(row)
  print(json.dumps({'entry':entry,'exit':code,'reason':reason}),flush=True)
 result['source_drift']=[name for name,digest in before.items() if not(tree/name).exists() or sha(tree/name)!=digest]
 result['source_read_set_after']={name:sha(tree/name) if (tree/name).exists() else None for name in before}
finally:
 shutil.rmtree(temporary); result['tmp_removed']=not temporary.exists(); result['finished_at']=datetime.datetime.now(datetime.timezone.utc).isoformat()
 (output/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'source_drift':result['source_drift'],'tmp_removed':result['tmp_removed']}),flush=True)
