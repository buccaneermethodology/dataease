"""独立执行已交付unittest；输出仅当前validation。"""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import time

OUT = Path(__file__).resolve().parent
SLICE = OUT.parent
SOURCE = Path('core/core-frontend/tests/quality/s052-tooling/business').resolve()
ENV = {'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC',
       'PYTHONDONTWRITEBYTECODE': '1', 'TMPDIR': str(OUT)}


def run(label, source, optimized=False):
    argv = [sys.executable] + (['-O'] if optimized else []) + ['-m', 'unittest', 'discover', '-s', str(source / 'tests'), '-v']
    start = time.time()
    result = subprocess.run(argv, cwd=OUT, env=ENV, capture_output=True, text=True, timeout=120)
    (OUT / (label + '.stdout')).write_text(result.stdout)
    (OUT / (label + '.stderr')).write_text(result.stderr)
    emitted = [json.loads(line) for line in result.stdout.splitlines() if line.startswith('{')]
    return {'label': label, 'argv': argv, 'exit': result.returncode, 'seconds': time.time() - start,
            'matrix_invocations': next((x['matrix_invocations'] for x in emitted if 'matrix_invocations' in x), None),
            'selection_guard_invocations': next((x['selection_guard_invocations'] for x in emitted if 'selection_guard_invocations' in x), None),
            'independent_boundary_invocations': next((x['independent_boundary_invocations'] for x in emitted if 'independent_boundary_invocations' in x), None),
            'same_family_boundary_invocations': next((x['same_family_boundary_invocations'] for x in emitted if 'same_family_boundary_invocations' in x), None),
            'independent_priority_invocations': next((x['independent_priority_invocations'] for x in emitted if 'independent_priority_invocations' in x), None),
            'priority_family_invocations': next((x['priority_family_invocations'] for x in emitted if 'priority_family_invocations' in x), None),
            'stdout_sha256': hashlib.sha256(result.stdout.encode()).hexdigest(),
            'stderr_sha256': hashlib.sha256(result.stderr.encode()).hexdigest()}


with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    futures = [executor.submit(run, 'independent-normal', SOURCE), executor.submit(run, 'independent-O', SOURCE, True)]
    results = [x.result() for x in futures]

with tempfile.TemporaryDirectory(prefix='s052-clean-source-', dir=OUT) as temporary:
    root = Path(temporary)
    with tarfile.open(SLICE / 'business-source-r003.tar.gz') as archive:
        for member in archive.getmembers():
            if not member.isfile() or member.name.startswith('/') or '..' in Path(member.name).parts:
                raise ValueError('unsafe source archive')
            target = root / member.name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.extractfile(member).read())
    results.append(run('independent-clean-normal', root / 'business'))
    results.append(run('independent-clean-O', root / 'business', True))
    source_members = [{'path': str(p.relative_to(root)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}
                      for p in sorted(root.rglob('*')) if p.is_file()]
cleaned = not root.exists()
report = {'runs': results, 'extracted_members': source_members, 'clean_source_tmp_removed': cleaned,
          'remaining_test_tmp': [x.name for x in OUT.iterdir() if x.is_dir()],
          'independent_UUT_execution': True, 'product_or_network': False}
(OUT / 'independent-replay-r003.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(report, ensure_ascii=False))
