"""按显式配置流式保存一次真实命令、完整输出、实际时间与绑定读回。"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import time


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


parser = argparse.ArgumentParser()
parser.add_argument('config', type=Path)
args = parser.parse_args()
config = json.loads(args.config.read_text())
output = Path(config['output']).resolve()
output.mkdir(parents=True, exist_ok=False)
cwd = Path(config['cwd']).resolve(strict=True)
refs = config.get('source_refs', [])
source_root = Path(config['source_root']).resolve(strict=True)
before = []
for ref in refs:
    actual = digest(source_root / ref['path'])
    if actual != ref['sha256']:
        raise RuntimeError('PRE_RUN_SOURCE_DRIFT:' + ref['path'])
    before.append({**ref, 'matched': True})
started_at = datetime.now(timezone.utc).isoformat()
start = time.monotonic()
with (output / 'stdout').open('wb') as stdout, (output / 'stderr').open('wb') as stderr:
    child = subprocess.Popen(config['argv'], cwd=cwd, stdout=stdout, stderr=stderr)
    exit_code = child.wait()
elapsed = time.monotonic() - start
after = [
    {**ref, 'actual_sha256': digest(source_root / ref['path'])}
    for ref in refs
]
for ref in after:
    ref['matched'] = ref['actual_sha256'] == ref['sha256']
report = {
    'schema_version': 's049_real_command_measurement_v1',
    'argv': config['argv'],
    'cwd': str(cwd),
    'source_root': str(source_root),
    'started_at': started_at,
    'finished_at': datetime.now(timezone.utc).isoformat(),
    'elapsed_seconds': elapsed,
    'exit': exit_code,
    'stdout_bytes': (output / 'stdout').stat().st_size,
    'stderr_bytes': (output / 'stderr').stat().st_size,
    'stdout_sha256': digest(output / 'stdout'),
    'stderr_sha256': digest(output / 'stderr'),
    'source_before': before,
    'source_after': after,
    'source_stable': all(ref['matched'] for ref in after),
}
(output / 'command.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in report.items() if key not in ['source_before', 'source_after']}, ensure_ascii=False))
