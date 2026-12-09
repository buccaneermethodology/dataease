"""在新的自有输出树复现弱化解析器的对照，不覆盖已有证据。"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import time

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True, type=Path)
args = parser.parse_args()
out = args.output.resolve()
if out.exists():
    raise RuntimeError('输出目录须原先不存在')
base = Path(__file__).resolve().parent / 'replay-tree'
shutil.copytree(base, out, symlinks=True)
relative = Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-output-r001')
work = out / relative
helper = work / 'prototype/s048-source-binding.mjs'
text = helper.read_text()
for before, after in [
    ("  demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')", "  demand(true, 'UNKNOWN_BYTES')"),
    ("  demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')", "  demand(true, 'EXACT_ONE_LINE')")
]:
    if text.count(before) != 1:
        raise RuntimeError('变异锚点漂移')
    text = text.replace(before, after)
helper.write_text(text)
executable = work / 'prototype/check-executable.mjs'
executable.write_text(executable.read_text().replace(str(base), str(out)))
runs = []
def run(name, script):
    argv = ['node', str(relative / script)]
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    tick = time.monotonic()
    child = subprocess.run(argv, cwd=out, capture_output=True, text=True, timeout=100)
    (out / (name + '.stdout')).write_text(child.stdout)
    (out / (name + '.stderr')).write_text(child.stderr)
    runs.append({'id': name, 'argv': argv, 'cwd': str(out), 'started_at': started,
                 'elapsed_seconds': time.monotonic() - tick, 'exit': child.returncode})
    return child
contract = run('weakened-contract', 'probe-contract.mjs')
if contract.returncode != 1 or 'SB-004-UNKNOWN-BYTE:MISSING_REJECTION' not in contract.stderr:
    raise RuntimeError('23案例未在目标断言拒绝弱化')
source = out / 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs'
source.write_bytes(source.read_bytes() + b'\n')
unknown_sha = hashlib.sha256(source.read_bytes()).hexdigest()
driver_text = (work / 'probe-integration.mjs').read_text()
needle = "assert.equal(actualSource.sha256, 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc')"
if driver_text.count(needle) != 1:
    raise RuntimeError('独立实际source断言锚点漂移')
driver_text = driver_text.replace(needle, "assert.equal(actualSource.sha256, '" + unknown_sha + "')")
driver_text = driver_text.replace("'integration-result.json'", "'integration-guard-mutant-result.json'").replace("'actual-child-row.json.gz'", "'actual-guard-mutant-child-row.json.gz'")
(work / 'probe-integration-guard-mutant.mjs').write_text(driver_text)
child = run('weakened-real-chain', 'probe-integration-guard-mutant.mjs')
if child.returncode != 0:
    raise RuntimeError(child.stderr)
(out / 'weakening-result.json').write_text(json.dumps({'runs': runs, 'unknown_source_sha256': unknown_sha,
    'conclusion': '弱化解析器让未登记字节通过真实39链，23控制入口独立拒绝弱化'}, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'unknown_source_sha256': unknown_sha, 'negative_gate_rejects': True,
                  'existing_trace_still_passes': True}, ensure_ascii=False))
