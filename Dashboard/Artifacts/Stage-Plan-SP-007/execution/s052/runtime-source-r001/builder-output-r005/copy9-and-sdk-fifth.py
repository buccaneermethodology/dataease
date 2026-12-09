"""本卡一次性9文件补种和一次标准SDK调用；不解析或自动补依赖。"""
from pathlib import Path
import datetime
import hashlib
import json
import shutil
import subprocess

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
BASE = REPO / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-r001'
OUT = BASE / 'builder-output-r005'
CONTRACT = BASE / 'cache-recovery-r004/completion-contract.json'
EXPECTED = 'b8967359dd4e87b1b23481cdf6076573f47310b631b17aba6ffe9d7f7bc3063a'

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def write_new(name, value):
    with (OUT / name).open('x') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write('\n')

if digest(CONTRACT) != EXPECTED:
    raise RuntimeError('frozen contract drift')
contract = json.loads(CONTRACT.read_bytes())
supplement_ref = contract['supplement_manifest_ref']
supplement_path = REPO / supplement_ref['path']
if digest(supplement_path) != supplement_ref['sha256']:
    raise RuntimeError('supplement manifest drift')
supplement = json.loads(supplement_path.read_bytes())
if supplement['file_count'] != 9 or len(supplement['files']) != 9:
    raise RuntimeError('not exact fixed9')
root = Path(contract['root'])
rows = []
for item in supplement['files']:
    source = Path(item['path'])
    relative = Path(item['relative_to_private_m2'])
    destination = root / 'm2' / relative
    if (relative.is_absolute() or '..' in relative.parts or source.is_symlink()
            or not source.is_file() or source.stat().st_size != item['bytes']
            or digest(source) != item['sha256']):
        raise RuntimeError('supplement source/path mismatch')
    existed = destination.exists()
    if existed:
        if destination.is_symlink() or not destination.is_file() or digest(destination) != item['sha256']:
            raise RuntimeError('different existing target')
    else:
        destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    if digest(destination) != item['sha256']:
        raise RuntimeError('copy mismatch')
    rows.append({**item, 'target': str(destination), 'existed_before': existed,
                 'target_sha256': digest(destination),
                 'action': 'reused_same_SHA' if existed else 'copied_exact_bytes'})
write_new('supplement-copy-manifest.json', {
    'at_utc': now(), 'file_count': len(rows), 'files': rows,
    'source_metadata_changed': False, 'copied_full_m2': False})
command = contract['commands_not_run'][0]
assert command['id'] == 'SDK-INSTALL' and command['env_inherit'] is False
started = now()
write_new('SDK-INSTALL-command.json', {
    'argv': command['argv'], 'cwd': command['cwd'],
    'env_exact': command['env_exact'], 'env_inherit': False,
    'started_at': started, 'executor': '/root/s052_independent_builder'})
with open(command['output_stdout'], 'x') as stdout, open(command['output_stderr'], 'x') as stderr:
    process = subprocess.Popen(command['argv'], cwd=command['cwd'],
                               env=command['env_exact'], stdout=stdout, stderr=stderr)
    write_new('SDK-INSTALL-live-process.json', {
        'pid': process.pid, 'started_at': started, 'stage': 'SDK-INSTALL-r005'})
    code = process.wait()
write_new('SDK-INSTALL-exit.json', {
    'pid': process.pid, 'started_at': started, 'finished_at': now(),
    'exit': code, 'stage': 'SDK-INSTALL-r005', 'backend_executed': False})
print(json.dumps({'copied9': True, 'stage': 'SDK-INSTALL-r005', 'exit': code,
                  'backend_executed': False, 'stdout': command['output_stdout'],
                  'stderr': command['output_stderr']}, ensure_ascii=False))
raise SystemExit(code)
