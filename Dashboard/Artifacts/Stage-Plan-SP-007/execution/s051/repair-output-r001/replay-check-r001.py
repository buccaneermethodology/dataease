import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
repo=Path(__file__).resolve().parents[6]
out=Path(__file__).resolve().parent
replay=Path('/tmp/de-s051-caller-repair-replay-r001').resolve()
inputs=json.loads((repo/'core/core-frontend/tests/quality/replay-inputs-r001.json').read_text())
loader=importlib.util.spec_from_file_location('caller_repair_replay',repo/'core/core-frontend/tests/quality/create-replay.py')
module=importlib.util.module_from_spec(loader);loader.loader.exec_module(module)
records=[]
assert module.validate_s051_inputs(repo,inputs)['group_sha256']==module.validate_s051_inputs(replay,inputs)['group_sha256']
records.append({'control':'original-five-source-replay','pass':True})
with tempfile.TemporaryDirectory(prefix='s051-repair-input-controls-') as directory:
 control=Path(directory)
 for row in inputs['s051_repair_frozen_inputs_r001']['files']:
  target=control/row['path'];target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(repo/row['path'],target)
 records.append({'control':'repair-valid-input','result':module.validate_s051_repair_inputs(control,inputs)})
 target=control/inputs['s051_repair_frozen_inputs_r001']['files'][0]['path'];before=target.read_bytes()
 for label,mutation in [('missing',lambda:target.unlink()),('digest',lambda:target.write_bytes(before+b'\n'))]:
  mutation()
  try:module.validate_s051_repair_inputs(control,inputs)
  except RuntimeError as error:records.append({'control':'repair-'+label,'classification':'execution_failure','error':str(error)})
  else:raise AssertionError('REPAIR_FAILURE_NOT_REJECTED:'+label)
  target.write_bytes(before)
 invalid=json.loads(json.dumps(inputs));invalid['s051_repair_frozen_inputs_r001']['files'].pop()
 try:module.validate_s051_repair_inputs(control,invalid)
 except RuntimeError as error:records.append({'control':'repair-group-omission','classification':'execution_failure','error':str(error)})
 else:raise AssertionError('REPAIR_GROUP_OMISSION_NOT_REJECTED')
focused=json.loads((out/'focused-final-r001.json').read_text())
assert len(focused['results'])==203 and len(set(row['id'] for row in focused['results']))==202
assert len(focused['s049_affected_results'])==48 and len(focused['repair_results'])==4 and len(focused['repair_controls'])==2
for row in focused['cleanups']:assert row['descriptors_restored'] and row['temp_removed'] and not row['cleanup_errors']
for row in focused['repair_controls']:
 assert row['exit']==1 and row['classification']=='bounded_negative_control_assertion'
 for cleanup in row['cleanup']:assert cleanup['descriptors_restored'] and cleanup['temp_removed'] and not cleanup['cleanup_errors']
records.append({'control':'repair-cleanup-and-original-denominator-readback','pass':True})
argv=['node','tests/quality/s051-diagnostic-cost/check.mjs','--report='+str(out/'replay-focused-r001.json')]
started=datetime.now(timezone.utc).isoformat()
child=subprocess.run(argv,cwd=replay/'core/core-frontend',capture_output=True,text=True)
records.append({'control':'clean-replay-repaired-entry','argv':argv,'cwd':str(replay/'core/core-frontend'),'started_at':started,'ended_at':datetime.now(timezone.utc).isoformat(),'exit':child.returncode,'stdout':child.stdout,'stderr':child.stderr})
(out/'replay-check-results-r001.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'replay_exit':child.returncode,'input_and_cleanup_controls':len(records)-1}))
raise SystemExit(child.returncode)
