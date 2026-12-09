from pathlib import Path
import subprocess,json,hashlib
repo=Path('/Users/xiaomei/Documents/projects/dataease')
out=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s047/builder-output'
root=Path('/private/tmp/dataease-s047-candidate-r002')
frontend=root/'core/core-frontend'
manifest=json.loads((out/'candidate-package-r002.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
checks=[]
# Missing a real frozen input in the isolated COPY must fail the real original helper runner.
fixture=next(root/x['path'] for x in manifest['files'] if x['path'].endswith('QueryTextSingleSelectExtractionFixtures-r007.json'))
original=fixture.read_bytes()
try:
 fixture.unlink()
 p=subprocess.run(['node','tests/filter-copy-query-reference/query-text-single-select-value-state.test.ts'],cwd=frontend,capture_output=True,text=True)
 (out/'missing-real-fixture.stdout').write_text(p.stdout);(out/'missing-real-fixture.stderr').write_text(p.stderr)
 assert p.returncode!=0 and 'ENOENT' in p.stderr
 checks.append({'kind':'real-helper-missing-fixture','exit':p.returncode,'path':str(fixture.relative_to(root)),'expected_sha256':sha(original)})
finally:fixture.write_bytes(original)
# A real default entry fails AFTER its original assertions; aggregate must remain nonzero
# while every other selected original unit entry still executes.
entry=frontend/'tests/filter-copy-pure/check.mjs';original=entry.read_bytes()
try:
 entry.write_bytes(original+b'\nprocess.exitCode = 7 // S047 isolated runner propagation negative control\n')
 p=subprocess.run(['node','tests/quality/run.mjs','--group','unit','--output',str(out/'child-failure-suite')],cwd=frontend,capture_output=True,text=True)
 (out/'child-failure-suite.log').write_text(p.stdout);(out/'child-failure-suite.stderr').write_text(p.stderr)
 report=json.loads((out/'child-failure-suite/results.json').read_text())
 assert p.returncode==1
 assert [x['exit'] for x in report['results'] if x['path']=='tests/filter-copy-pure/check.mjs']==[7]
 assert all(x['exit']==0 for x in report['results'] if x['path']!='tests/filter-copy-pure/check.mjs')
 checks.append({'kind':'actual-child-7-aggregate-1','exit':p.returncode,'selected':report['selected'],'passed':report['passed'],'failing_entry':'tests/filter-copy-pure/check.mjs','original_sha256':sha(original)})
finally:entry.write_bytes(original)
# Prove the copy has all delivered bytes again, including backend ignored source/cases.
for item in manifest['files']:
 assert sha((root/item['path']).read_bytes())==item['sha256'],item['path']
(out/'replay-negative-results.json').write_text(json.dumps({'checks':checks,'restored_all_candidate_files':len(manifest['files']),'no_original_fixture_changed':True},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'checks':checks,'restored_all_candidate_files':len(manifest['files'])}))
