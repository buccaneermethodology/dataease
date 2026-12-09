import datetime
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys


output = Path(__file__).resolve().parent
plan = json.loads((output / 'input.json').read_text())
tree = Path(plan['tree']).resolve()
temporary = Path(plan['temp_owner']).resolve()
if tree.parent != temporary or not temporary.name.startswith('s049-legacy53-'):
    raise RuntimeError('UNEXPECTED_TEMPORARY_OWNER')


def source_hashes():
    return {
        str(path.relative_to(tree)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in tree.rglob('*')
        if path.is_file() and 'node_modules' not in path.parts
    }


before = source_hashes()
started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = {'started_at': started_at, 'source_files': len(before)}
try:
    process = subprocess.run(['node', str(output / 'run.mjs')], cwd=tree / 'core/core-frontend')
    after = source_hashes()
    result.update({
        'exit': process.returncode,
        'source_drift': [key for key in before.keys() | after.keys() if before.get(key) != after.get(key)]
    })
finally:
    shutil.rmtree(temporary)
    result['finished_at'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    result['temp_removed'] = not temporary.exists()
    (output / 'results.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
sys.exit(process.returncode)
