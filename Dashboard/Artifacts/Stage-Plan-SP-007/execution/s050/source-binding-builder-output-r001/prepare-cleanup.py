import json,shutil
from pathlib import Path
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-builder-output-r001';target=out/'cleanup-tree';group=json.loads((root/'core/core-frontend/tests/quality/replay-inputs-r001.json').read_text())['s050_s048_source_binding_inputs_r001'];paths=[r['path'] for r in group['files']]+['core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs','core/core-frontend/tests/quality/s049-paste-reliability/check-s048-source-binding.mjs']
for name in paths:
 dest=target/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/name,dest)
print('actual maintained controller and fixed inputs copied')
