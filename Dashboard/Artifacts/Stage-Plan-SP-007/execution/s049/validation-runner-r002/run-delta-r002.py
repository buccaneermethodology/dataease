"""独立重建树的真实入口、符号链接及重建工具检查。"""
from pathlib import Path
import hashlib
import json
import subprocess
import time

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[5]
STATE = json.loads((OUT / 'source-audit-r002.json').read_text())
TEMP = Path(STATE['temp'])
TREE = Path(STATE['tree'])
FRONT = Path(STATE['frontend'])
REPAIR = OUT.parent/'test-runner-repair-output-r001'
OLD = OUT.parent/'test-runner-builder-output-r001'
LOGS = OUT/'logs'
LOGS.mkdir(exist_ok=True)
RESULTS = []
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def run(label, argv, cwd=None):
    started = time.time()
    result = subprocess.run(argv, cwd=cwd or FRONT, capture_output=True, text=True, timeout=90)
    (LOGS/(label+'.stdout')).write_text(result.stdout)
    (LOGS/(label+'.stderr')).write_text(result.stderr)
    row = dict(label=label, argv=[str(x) for x in argv], cwd=str(cwd or FRONT),
               exit=result.returncode, elapsed_seconds=round(time.time()-started, 3),
               stdout_sha256=hashlib.sha256(result.stdout.encode()).hexdigest(),
               stderr_sha256=hashlib.sha256(result.stderr.encode()).hexdigest())
    RESULTS.append(row)
    (OUT/'command-results-r002.json').write_text(json.dumps(RESULTS, ensure_ascii=False, indent=2))
    print(json.dumps(row, ensure_ascii=False), flush=True)
    return result


def main():
    run('runner-file', ['node', str(FRONT/'tests/quality/check-runner.mjs')], cwd=TREE)
    run('quality-file', ['node', 'tests/quality/run.mjs', '--group', 'quality'])
    run('types', ['node', 'tests/quality/check-types.mjs'])
    run('version', ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--case', 'S049-RUNNER-VERSION'])
    for label in ['s048-omission', 's049-omission', 'unknown-schema', 'duplicate-path']:
        run('trace-'+label, ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--trace', 'S049-NEGATIVE-CONTROLS/'+label])
    links = TEMP/'cli-links'
    links.mkdir()
    for name in ['run.mjs', 'check-runner.mjs']:
        (links/name).symlink_to(FRONT/'tests/quality'/name)
    run('runner-symlink', ['node', str(links/'check-runner.mjs')], cwd=links)
    run('quality-symlink', ['node', str(links/'run.mjs'), '--group', 'quality'], cwd=links)

    rebuilt = TEMP/'builder-helper-rebuild'
    def args(manifest, output):
        return [str(REPAIR/'rebuild-overlay.py'), '--base-archive', str(OLD/'candidate-source-r002.tar.gz'),
                '--base-manifest', str(OLD/'candidate-package-r002.json'),
                '--overlay-archive', str(REPAIR/'runner-eight-paths-r001.tar.gz'),
                '--overlay-manifest', str(manifest), '--output', str(output),
                '--node-modules', str(ROOT/'core/core-frontend/node_modules')]
    r = run('rebuild-helper', ['python3', *args(REPAIR/'overlay-manifest.json', rebuilt)], cwd=Path('/private/tmp'))
    assert r.returncode == 0
    base = json.loads((OLD/'candidate-package-r002.json').read_text())
    overlay = json.loads((REPAIR/'overlay-manifest.json').read_text())
    expected = {x['path']:x['sha256'] for x in base['files']}
    expected.update({x['path']:x['after_sha256'] for x in overlay['files']})
    mismatches = [p for p,h in expected.items() if sha(rebuilt/p) != h]
    assert not mismatches
    (OUT/'helper-rebuild-check-r002.json').write_text(json.dumps(dict(verified_files=len(expected), mismatches=mismatches), indent=2))
    invalid = TEMP/'invalid-overlay.json'
    value = dict(overlay, schema_version='unknown')
    invalid.write_text(json.dumps(value))
    for mode in ['normal', 'optimized']:
        dest = TEMP/('invalid-'+mode)
        r = run('helper-schema-'+mode, ['python3', *(['-O'] if mode=='optimized' else []), *args(invalid, dest)], cwd=Path('/private/tmp'))
        assert r.returncode != 0 and '未知overlay schema' in r.stderr and not dest.exists()
    run('eslint-original', ['./node_modules/.bin/eslint', 'tests/quality/run.mjs', 'tests/quality/check-runner.mjs', 'tests/c2-refresh-disposal/check.mjs'], cwd=ROOT/'core/core-frontend')
    run('diff-check', ['git', 'diff', '--check', '--', *[x['path'] for x in overlay['files']]], cwd=ROOT)


if __name__ == '__main__':
    main()
