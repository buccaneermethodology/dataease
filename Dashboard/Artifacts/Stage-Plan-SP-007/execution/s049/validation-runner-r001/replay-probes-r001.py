"""重放故障与来源探针，使用冻结r002副本。"""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
import time

OUT = Path(__file__).resolve().parent
S = json.loads((OUT / 'source-audit-r001.json').read_text())
TREE = Path(S['tree'])
FRONT = Path(S['frontend'])
TEMP = Path(S['temp'])
REPO = OUT.parents[5]
RESULTS = []
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def run(label, argv, cwd=None):
    start = time.time()
    r = subprocess.run(argv, cwd=cwd or Path('/private/tmp'), capture_output=True, text=True, timeout=100)
    (OUT / 'logs' / (label + '.stdout')).write_text(r.stdout)
    (OUT / 'logs' / (label + '.stderr')).write_text(r.stderr)
    row = dict(label=label, argv=[str(x) for x in argv], cwd=str(cwd or Path('/private/tmp')),
               exit=r.returncode, elapsed_seconds=round(time.time()-start, 3))
    RESULTS.append(row)
    (OUT / 'replay-results-r001.json').write_text(json.dumps(RESULTS, ensure_ascii=False, indent=2))
    print(json.dumps(row, ensure_ascii=False), flush=True)
    return r


def main():
    # 仅供原脚本只读Git来源命令访问，不创建或变更Git状态。
    if (TREE / '.git').is_symlink():
        (TREE / '.git').unlink()
    (TREE / '.git').symlink_to(REPO / '.git', target_is_directory=True)
    creator = FRONT / 'tests/quality/create-replay.py'
    inputs = FRONT / 'tests/quality/replay-inputs-r001.json'
    original = inputs.read_bytes()
    parsed = json.loads(original)
    for optimized in [False, True]:
        mode = 'optimized' if optimized else 'normal'
        base = ['python3'] + (['-O'] if optimized else []) + [str(creator)]
        def command(label):
            dest = TEMP / label
            return base + ['--output', str(dest), '--manifest-output', str(TEMP / (label+'.json')),
                           '--archive-output', str(TEMP / (label+'.tar.gz')),
                           '--node-modules', str(REPO / 'core/core-frontend/node_modules')]
        bad = dict(parsed, schema_version='unknown')
        try:
            inputs.write_text(json.dumps(bad))
            r = run(mode+'-unknown-schema', command(mode+'-unknown-schema'))
            assert r.returncode != 0 and '未知重放输入schema' in r.stderr
            assert not (TEMP/(mode+'-unknown-schema')).exists()
        finally:
            inputs.write_bytes(original)
        missing = TREE / parsed['s049_historical_inputs_r001'][0]
        hidden = missing.with_name(missing.name+'.validator-hidden')
        try:
            missing.rename(hidden)
            r = run(mode+'-missing-input', command(mode+'-missing-input'))
            assert r.returncode != 0 and '所需候选源缺失' in r.stderr
            assert not (TEMP/(mode+'-missing-input')).exists()
        finally:
            hidden.rename(missing)
        r = run(mode+'-valid', command(mode+'-valid'))
        assert r.returncode == 0, r.stderr
        manifest = json.loads((TEMP/(mode+'-valid.json')).read_text())
        dest = TEMP/(mode+'-valid')
        bad_hash = [x['path'] for x in manifest['files'] if sha(dest/x['path']) != x['sha256']]
        assert not bad_hash
        RESULTS[-1].update(files=len(manifest['files']), mismatches=bad_hash, archive_sha256=sha(TEMP/(mode+'-valid.tar.gz')))

    # 实际入口缺父包与历史归档负控，恢复后逐SHA核对。
    cases = TREE / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/cases-r004.json'
    parent = cases.parent/json.loads(cases.read_text())['parent_ref']['path']
    historical = TREE / parsed['s049_historical_inputs_r001'][0]
    for label, file, argv in [
        ('missing-real-parent', parent, ['node', str(FRONT/'tests/quality/s049-paste-reliability/check.mjs'), '--case', 'S049-RUNNER-VERSION']),
        ('missing-historical', historical, ['node', str(FRONT/'tests/c2-refresh-disposal/check.mjs'), '--version', 'historical-r003'])
    ]:
        before = sha(file)
        hidden = file.with_name(file.name+'.validator-hidden')
        try:
            file.rename(hidden)
            r = run(label, argv)
            assert r.returncode == 2
        finally:
            hidden.rename(file)
        assert sha(file) == before
        RESULTS[-1]['restored_sha256'] = before

    # 原r001独立回放，保留与r002分开的字节身份。
    builder = OUT.parent/'test-runner-builder-output-r001'
    archive = builder/'candidate-source.tar.gz'
    manifest = json.loads((builder/'candidate-package.json').read_text())
    tree = TEMP/'r001'
    tree.mkdir()
    records = {x['path']:x['sha256'] for x in manifest['files']}
    with tarfile.open(archive) as package:
        names = []
        for member in package.getmembers():
            p = Path(member.name)
            assert member.isfile() and not p.is_absolute() and '..' not in p.parts
            data = package.extractfile(member).read()
            assert hashlib.sha256(data).hexdigest() == records[member.name]
            names.append(member.name)
            target = tree/member.name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
    assert set(names) == set(records) and len(names) == len(set(names))
    frontend = tree/'core/core-frontend'
    (frontend/'node_modules').symlink_to(REPO/'core/core-frontend/node_modules', target_is_directory=True)
    r = run('r001-current-c2', ['node', str(frontend/'tests/c2-refresh-disposal/check.mjs')], cwd=tree)
    x = json.loads(r.stdout)
    RESULTS[-1].update(archive_sha256=sha(archive), files=len(names),
                       trace_count=x['trace_count'], mapping_count=x['mapping_count'])
    (OUT / 'replay-results-r001.json').write_text(json.dumps(RESULTS, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
