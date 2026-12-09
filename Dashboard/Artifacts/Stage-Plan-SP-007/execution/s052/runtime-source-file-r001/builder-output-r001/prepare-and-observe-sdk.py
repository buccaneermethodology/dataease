"""本卡固定准备与唯一Maven观察；没有依赖求解、补库或重试逻辑。"""
from pathlib import Path
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import time
from urllib.parse import urlparse, unquote

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
BASE = REPO / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-file-r001'
OUT = BASE / 'builder-output-r001'
CONTRACT = BASE / 'completion-contract.json'
EXPECTED = '743053f3d04aa91c5fdd7a38ca3e33babfd336bb11557a3a056a6ca9bfc83e9f'
CACHE = Path('/Users/xiaomei/.m2/repository')

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def ref(path):
    return {'path': str(path), 'sha256': digest(path), 'bytes': path.stat().st_size}

def write(name, data):
    with (OUT / name).open('x') as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')

os.umask(0o077)
assert digest(CONTRACT) == EXPECTED
contract = json.loads(CONTRACT.read_bytes())
manifest_ref = contract['input_manifest_ref']
manifest_path = REPO / manifest_ref['path']
assert digest(manifest_path) == manifest_ref['sha256']
manifest = json.loads(manifest_path.read_bytes())
root = Path(manifest['task_private_root'])
assert not root.exists() and not root.is_symlink()
for parent in root.parents:
    assert not parent.is_symlink(), str(parent)
for key in ['source_files', 'seed_files', 'toolchain']:
    for item in manifest[key]:
        source = Path(item['path'])
        source = source if source.is_absolute() else REPO / source
        assert source.is_file() and not source.is_symlink()
        assert source.stat().st_size == item['bytes'] and digest(source) == item['sha256']
root.mkdir(mode=0o700)
for name in ['source', 'm2', 'home', 'tmp', 'control', 'logs', 'artifacts']:
    (root / name).mkdir(mode=0o700)
copied = []
for key, target_key, rel_key in [('source_files', 'source', 'private_relative_path'),
                                ('seed_files', 'm2', 'relative_to_private_m2')]:
    for item in manifest[key]:
        source = Path(item['path'])
        source = source if source.is_absolute() else REPO / source
        relative = Path(item[rel_key])
        assert not relative.is_absolute() and '..' not in relative.parts
        assert source.resolve().is_relative_to(REPO if key == 'source_files' else CACHE)
        target = root / target_key / relative
        target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        assert not target.exists()
        shutil.copy2(source, target)
        assert digest(target) == item['sha256']
        copied.append({'kind': key, 'source': str(source), **ref(target)})
(root / 'source/core/core-frontend/dist').mkdir(mode=0o700, parents=True)
settings = []
for key, content_key in [('settings_user', 'user_settings_utf8'),
                         ('settings_global', 'global_settings_utf8')]:
    path = Path(manifest['paths'][key])
    descriptor = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(descriptor, 'wb') as stream:
        stream.write(manifest[content_key].encode('utf-8'))
    settings.append(ref(path))
metadata = root / 'm2' / manifest['metadata_before']['path_in_m2']
assert digest(metadata) == manifest['metadata_before']['sha256']
write('preparation-manifest.json', {
    'at_utc': now(), 'new_root': str(root), 'umask': '0077', 'root_mode': '0700',
    'source_count': 1169, 'seed_count': 559, 'copied': copied, 'settings': settings,
    'toolchain_verified': manifest['toolchain'], 'metadata_central_before': ref(metadata),
    'private_metadata_directory_before': [ref(p) for p in sorted(metadata.parent.iterdir()) if p.is_file()],
    'backend_executed': False, 'initial_root_was_absent': True})
command = contract['single_command']
assert command == manifest['single_command'] and command['env_inherit'] is False
assert '-o' in command['argv'] and '-Daether.offline.protocols=file' in command['argv']
started = now()
write('SDK-command.json', {**command, 'started_at': started,
                           'executor': '/root/s052_independent_builder'})
violations = []
with open(command['output_stdout'], 'x') as stdout, open(command['output_stderr'], 'x') as stderr:
    process = subprocess.Popen(command['argv'], cwd=command['cwd'],
                               env=command['env_exact'], stdout=stdout, stderr=stderr)
    write('SDK-live-process.json', {'pid': process.pid, 'started_at': started})
    offset = 0
    pending = ''
    with open(command['output_stdout']) as observe:
        while process.poll() is None:
            observe.seek(offset)
            chunk = observe.read()
            offset = observe.tell()
            lines = (pending + chunk).split('\n')
            pending = lines.pop()
            for line in lines:
                # 配置URL或offline拒绝不是实际传输；只检查标准transfer事件。
                if 'Downloading from ' not in line and 'Downloaded from ' not in line:
                    continue
                match = re.search(r'(?:Downloading|Downloaded) from [^:]+: (\S+)', line)
                if not match:
                    continue
                url = urlparse(match.group(1))
                if url.scheme != 'file' or url.netloc or not Path(unquote(url.path)).resolve().is_relative_to(CACHE):
                    violations.append({'event': line, 'at_utc': now()})
                    process.terminate()
                    break
            if violations:
                break
            time.sleep(0.1)
    try:
        code = process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        code = process.wait()
write('SDK-exit.json', {'pid': process.pid, 'started_at': started,
                        'finished_at': now(), 'exit': code,
                        'observed_transfer_boundary_violations': violations,
                        'backend_executed': False, 'retry_executed': False,
                        'monitor_scope': '标准stdout传输事件；非OS全IO或禁网证明'})
print(json.dumps({'exit': code, 'boundary_violations': len(violations),
                  'backend_executed': False, 'retry_executed': False}, ensure_ascii=False))
raise SystemExit(code)
