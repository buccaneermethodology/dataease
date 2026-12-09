"""本卡唯一正常backend package，固定合同输入，无重试/补库逻辑。"""
from pathlib import Path
from urllib.parse import urlparse, unquote
import datetime
import hashlib
import json
import os
import re
import subprocess
import time

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
BASE = REPO / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-backend-file-r001'
OUT = BASE / 'builder-output-r001'
CONTRACT = BASE / 'completion-contract.json'
EXPECTED = '3e13eb04c2dd9fa62b3541104cfe711e08d97a2a0a7b5075607850af1bb46905'
CACHE = Path('/Users/xiaomei/.m2/repository')

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def write(name, data):
    with (OUT / name).open('x') as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')

os.umask(0o077)
assert hashlib.sha256(CONTRACT.read_bytes()).hexdigest() == EXPECTED
contract = json.loads(CONTRACT.read_bytes())
command = contract['single_command']
assert command['argv'][-2:] == ['package', '-Pdesktop']
assert command['env_inherit'] is False and '-o' in command['argv']
assert '-Daether.offline.protocols=file' in command['argv']
assert not (Path(command['cwd']) / 'core/core-backend/target').exists()
started = now()
write('BACKEND-command.json', {**command, 'started_at': started,
                               'executor': '/root/s052_independent_builder'})
violations = []
with open(command['output_stdout'], 'x') as stdout, open(command['output_stderr'], 'x') as stderr:
    process = subprocess.Popen(command['argv'], cwd=command['cwd'],
                               env=command['env_exact'], stdout=stdout, stderr=stderr)
    write('BACKEND-live-process.json', {'pid': process.pid, 'started_at': started})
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
                match = re.search(r'(?:Downloading|Downloaded) from [^:]+: (\S+)', line)
                if match is None:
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
write('BACKEND-exit.json', {'pid': process.pid, 'started_at': started,
                            'finished_at': now(), 'exit': code,
                            'standard_transfer_boundary_violations': violations,
                            'SDK_rerun': False, 'retry': False,
                            'monitor_scope': '标准stdout transfer事件；非OS全IO或禁网证明'})
print(json.dumps({'exit': code, 'boundary_violations': len(violations),
                  'SDK_rerun': False, 'retry': False}, ensure_ascii=False))
raise SystemExit(code)
