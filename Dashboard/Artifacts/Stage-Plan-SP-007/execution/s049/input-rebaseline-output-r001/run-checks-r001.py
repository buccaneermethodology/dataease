import json
import subprocess
import sys
from pathlib import Path

OUTPUT = Path(__file__).resolve().parent
BASE = OUTPUT.parent
ROOT = BASE.parents[4]
if sys.flags.optimize:
    raise RuntimeError('OPTIMIZED_PYTHON_FORBIDDEN')
commands = [
    [sys.executable, '-B', str(OUTPUT / 'materialize-r005.py'), '--check', '--json-out', str(OUTPUT / 'materialized-registry-r005.json')],
    [sys.executable, '-B', str(OUTPUT / 'audit-r005.py')],
    [sys.executable, str(ROOT / '.codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py'),
     'validate', str(BASE / 'input-rebaseline-package-r001/card.json'), '--repo', str(ROOT),
     '--expected-card-sha256', '6f3ec3e8c75184674569be7a528d1c990cfbcdc70db58d700b97a2e4ba55cf7c']
]
results = []
for index, argv in enumerate(commands, 1):
    completed = subprocess.run(argv, cwd=ROOT, text=True, capture_output=True)
    stem = 'check-' + str(index).zfill(2)
    (OUTPUT / (stem + '.stdout')).write_text(completed.stdout)
    (OUTPUT / (stem + '.stderr')).write_text(completed.stderr)
    results.append({'argv': argv, 'cwd': str(ROOT), 'exit_code': completed.returncode,
                    'stdout': stem + '.stdout', 'stderr': stem + '.stderr'})
    if completed.returncode:
        (OUTPUT / 'commands-r001.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
        raise RuntimeError('MECHANICAL_COMMAND_FAILED:' + stem)
(OUTPUT / 'commands-r001.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'commands': len(results), 'all_exit_zero': True}))
