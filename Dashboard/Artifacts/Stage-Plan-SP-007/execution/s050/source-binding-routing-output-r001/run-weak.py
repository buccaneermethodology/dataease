import datetime
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import time
root=Path.cwd()
session=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out=session/'source-binding-routing-output-r001'
weak=out/'weak-tree'
if weak.exists(): raise RuntimeError('弱化候选树必须原先不存在')
shutil.copytree(out/'healthy-tree',weak,symlinks=True)
folder=Path('core/core-frontend/tests/quality/s049-paste-reliability')
helper=weak/folder/'s048-source-binding.mjs'
text=helper.read_text()
for before, after in [("demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')", "demand(true, 'UNKNOWN_BYTES')"),("demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')", "demand(true, 'EXACT_ONE_LINE')")]:
    assert text.count(before)==1
    text=text.replace(before,after)
helper.write_text(text)
reviewer=session/'pre-review-probes-r003/mutant-tree/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-output-r001/prototype/s048-source-binding.mjs'
assert helper.read_bytes()==reviewer.read_bytes()
source=weak/'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs'
source.write_bytes(source.read_bytes()+b'\n')
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(source)=='152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb'
# 关闭执行时同步移除其结果 refs 的合并；解析器、读集声明与输入一律保留。
unhooked=out/'check-unhooked.mjs'
s=unhooked.read_text()
needle='[...new Map([...s048SourceBinding.source_refs, ...sourceBindingControls.source_refs].map(ref => [JSON.stringify([ref.path, ref.sha256]), ref])).values()]'
assert s.count(needle)==1
s=s.replace(needle,'s048SourceBinding.source_refs')
unhooked.write_text(s)
variant=out/'variant-sources'; variant.mkdir()
for name in ['check-hooked.mjs','check-unhooked.mjs','controller-source.mjs']:
    shutil.copyfile(out/name,variant/name)
initial={'helper_sha256':sha(helper),'source_sha256':sha(source),'record_sha256':sha(weak/folder/'s048-source-evolution-r001.json'),'cases_sha256':sha(weak/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json')}
assert initial['record_sha256']=='2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1'
assert initial['cases_sha256']=='6cefafd4b1e66b549e6e97eb1a294446f754f685c19f2308a35411367fc1a87d'
runs=[]
for mode,variant_name in [('weak-unhooked','check-unhooked.mjs'),('weak-hooked','check-hooked.mjs')]:
    shutil.copyfile(variant/variant_name,weak/folder/'check.mjs')
    before={'helper_sha256':sha(helper),'source_sha256':sha(source),'record_sha256':sha(weak/folder/'s048-source-evolution-r001.json'),'cases_sha256':sha(weak/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json')}
    assert before==initial
    prefix=out/mode
    argv=['node',str(out/'probe-routing-driver.mjs'),mode,str(prefix)]
    started=datetime.datetime.now(datetime.timezone.utc).isoformat(); tick=time.monotonic()
    p=subprocess.run(argv,cwd=weak,capture_output=True,text=True,timeout=180)
    (out/(mode+'.stdout')).write_text(p.stdout); (out/(mode+'.stderr')).write_text(p.stderr)
    run={'argv':argv,'cwd':str(weak),'started_at':started,'elapsed_seconds':time.monotonic()-tick,'exit':p.returncode,'actual_check_sha256':sha(weak/folder/'check.mjs'),'preserved_snapshot':str((variant/variant_name).relative_to(root)),'same_input_and_helper':before}
    (out/(mode+'-run.json')).write_text(json.dumps(run,ensure_ascii=False,indent=2)+'\n'); runs.append(run)
    print(json.dumps(run,ensure_ascii=False),flush=True)
    expected_exit = 2 if mode == 'weak-hooked' else 0
    if p.returncode != expected_exit: raise RuntimeError(p.stderr)
    assert sha(helper)==initial['helper_sha256'] and sha(source)==initial['source_sha256']
(out/'same-mutant-comparison.json').write_text(json.dumps({'reviewer_helper':str(reviewer.relative_to(root)),'same_mutant_sha256':sha(helper),'same_input_sha256':sha(source),'runs':runs},ensure_ascii=False,indent=2)+'\n')
