"""独立冻结树探针，只向本验证目录及自有临时树写入。"""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import time

OUT = Path(__file__).resolve().parent
STATE = json.loads((OUT / 'source-audit-r001.json').read_text())
TREE = Path(STATE['tree'])
FRONT = Path(STATE['frontend'])
LOGS = OUT / 'logs'
LOGS.mkdir(exist_ok=True)
RESULTS = []


def run(label, argv, cwd=None, timeout=90, env=None):
    started = time.time()
    result = subprocess.run(argv, cwd=cwd or FRONT, env=env, text=True,
                            capture_output=True, timeout=timeout)
    (LOGS / (label + '.stdout')).write_text(result.stdout)
    (LOGS / (label + '.stderr')).write_text(result.stderr)
    row = dict(label=label, argv=[str(x) for x in argv], cwd=str(cwd or FRONT),
               exit=result.returncode, elapsed_seconds=round(time.time() - started, 3),
               stdout_sha256=hashlib.sha256(result.stdout.encode()).hexdigest(),
               stderr_sha256=hashlib.sha256(result.stderr.encode()).hexdigest())
    RESULTS.append(row)
    (OUT / 'command-results-r001.json').write_text(json.dumps(RESULTS, ensure_ascii=False, indent=2))
    print(json.dumps(row, ensure_ascii=False), flush=True)
    return result


def main():
    run('runner-root-cwd', ['node', str(FRONT / 'tests/quality/check-runner.mjs')], cwd=TREE)
    run('runner-other-cwd', ['node', str(FRONT / 'tests/quality/check-runner.mjs')], cwd=Path('/private/tmp'))
    run('quality-group', ['node', 'tests/quality/run.mjs', '--group', 'quality'])
    run('main-version', ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--case', 'S049-RUNNER-VERSION'])
    for trace in ['s048-omission', 's049-omission', 'unknown-schema', 'duplicate-path']:
        run('main-negative-' + trace, ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--trace', 'S049-NEGATIVE-CONTROLS/' + trace])
    run('current-c2', ['node', 'tests/c2-refresh-disposal/check.mjs'])
    before = set(Path(os.environ.get('TMPDIR', '/tmp')).glob('c2-historical-r003-*'))
    run('historical-c2', ['node', str(FRONT / 'tests/c2-refresh-disposal/check.mjs'), '--version', 'historical-r003'], cwd=Path('/private/tmp'))
    after = set(Path(os.environ.get('TMPDIR', '/tmp')).glob('c2-historical-r003-*'))
    (OUT / 'historical-cleanup-r001.json').write_text(json.dumps(dict(before=[str(x) for x in before], after=[str(x) for x in after], new_remaining=[str(x) for x in after-before]), indent=2))
    run('materializer', ['python3', str(TREE / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-minor-output-r001/materialize-r004.py'), '--check'], cwd=TREE)
    run('eslint', [str(FRONT / 'node_modules/.bin/eslint'), 'tests/quality/run.mjs', 'tests/quality/check-runner.mjs', 'tests/c2-refresh-disposal/check.mjs'])


if __name__ == '__main__':
    main()
