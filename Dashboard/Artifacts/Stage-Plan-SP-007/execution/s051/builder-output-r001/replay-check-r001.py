import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone

repo=Path(__file__).resolve().parents[6]
out=Path(__file__).resolve().parent
replay=Path('/tmp/de-s051-builder-replay-r003').resolve()
inputs=json.loads((repo/'core/core-frontend/tests/quality/replay-inputs-r001.json').read_text())
spec=importlib.util.spec_from_file_location('candidate_replay',repo/'core/core-frontend/tests/quality/create-replay.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
records=[]
with tempfile.TemporaryDirectory(prefix='s051-input-controls-') as directory:
    control=Path(directory)
    for row in inputs['s051_frozen_inputs_r001']['files']:
        target=control/row['path'];target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(repo/row['path'],target)
    records.append({'control':'valid-input','result':module.validate_s051_inputs(control,inputs)})
    target=control/inputs['s051_frozen_inputs_r001']['files'][0]['path']
    before=target.read_bytes()
    for label,mutation in [('missing',lambda:target.unlink()),('digest',lambda:target.write_bytes(before+b'\n'))]:
        mutation()
        try: module.validate_s051_inputs(control,inputs)
        except RuntimeError as error: records.append({'control':label,'classification':'execution_failure','error':str(error)})
        else: raise AssertionError('INPUT_FAILURE_NOT_REJECTED:'+label)
        target.write_bytes(before)
    invalid=json.loads(json.dumps(inputs));invalid['s051_frozen_inputs_r001']['files'].pop()
    try:module.validate_s051_inputs(control,invalid)
    except RuntimeError as error:records.append({'control':'group-omission','classification':'execution_failure','error':str(error)})
    else:raise AssertionError('GROUP_OMISSION_NOT_REJECTED')
# 每个控制的真实清理报告必须恢复descriptor和临时目录；受控cleanup故障允许唯一人工注入错误。
focused=json.loads((out/'focused-final-r003.json').read_text())
for row in focused['results']:
    if not row['id'].startswith('S051-C10-') or 'cleanup' not in row: continue
    assert row['cleanup'],row['id']
    for cleanup in row['cleanup']:
        assert cleanup['descriptors_restored'] and cleanup['temp_removed'],row['id']
        if row['id']!='S051-C10-cleanup':assert not cleanup['cleanup_errors'],row['id']
records.append({'control':'all-counter-loader-cleanup-readback','pass':True})
argv=['node','tests/quality/s051-diagnostic-cost/check.mjs','--report='+str(out/'replay-focused-r003.json')]
start=datetime.now(timezone.utc).isoformat()
child=subprocess.run(argv,cwd=replay/'core/core-frontend',capture_output=True,text=True)
records.append({'control':'clean-replay-new-entry','argv':argv,'cwd':str(replay/'core/core-frontend'),'started_at':start,'ended_at':datetime.now(timezone.utc).isoformat(),'exit':child.returncode,'stdout':child.stdout,'stderr':child.stderr})
(out/'replay-check-results-r001.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'replay_exit':child.returncode,'input_controls':len(records)-1},ensure_ascii=False))
raise SystemExit(child.returncode)
