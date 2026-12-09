"""图片小实现独立实际运行/源码隔离重放，仅写当前validation。"""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile

OUT = Path(__file__).resolve().parent
EFFECTIVE = OUT.parent
PROJECT = Path('core/core-frontend/tests/quality/s052-tooling').resolve()
NODE = shutil.which('node')
ENV = {'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'TMPDIR': str(OUT)}


def run(label, project):
    command = [NODE, '--test', '--test-reporter=tap', str(project / 'image/compare-png.test.mjs')]
    result = subprocess.run(command, cwd=OUT, env=ENV, capture_output=True, text=True, timeout=30)
    (OUT / (label + '.tap')).write_text(result.stdout)
    (OUT / (label + '.stderr')).write_text(result.stderr)
    counts = {name: int(re.search(r'^# ' + name + r' (\d+)$', result.stdout, re.M)[1])
              for name in ['tests', 'pass', 'fail', 'skipped', 'todo']}
    observations = subprocess.run([NODE, str(project / 'image/observe-decoder-tolerance.mjs')],
                                  cwd=OUT, env=ENV, capture_output=True, text=True, timeout=10)
    (OUT / (label + '-observations.stdout')).write_text(observations.stdout)
    (OUT / (label + '-observations.stderr')).write_text(observations.stderr)
    return {'label': label, 'command': command, 'test_exit': result.returncode, 'counts': counts,
            'test_case_names': re.findall(r'^# Subtest: (.*)$', result.stdout, re.M),
            'observation_exit': observations.returncode, 'observations': json.loads(observations.stdout)}


results = [run('independent-workspace', PROJECT)]
with tempfile.TemporaryDirectory(prefix='s052-image-source-', dir=OUT) as temporary:
    root = Path(temporary)
    members = []
    with tarfile.open(EFFECTIVE / 'image-source-package.tar.gz') as archive:
        for member in archive.getmembers():
            if not member.isfile() or member.name.startswith('/') or '..' in Path(member.name).parts:
                raise ValueError('unsafe source package')
            target = root / member.name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.extractfile(member).read())
            members.append({'path': member.name, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest()})
    # 只复用并复制已独立核SRI的pngjs实际安装字节，不安装、不从网络取包。
    dependency = PROJECT / 'node_modules/pngjs'
    shutil.copytree(dependency, root / 'node_modules/pngjs')
    copied = [{'path': str(p.relative_to(root / 'node_modules/pngjs')), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}
              for p in sorted((root / 'node_modules/pngjs').rglob('*')) if p.is_file()]
    results.append(run('independent-isolated-source', root))
report = {'runs': results, 'archive_members': members, 'copied_pngjs_files': copied,
          'source_tmp_removed': not root.exists(),
          'remaining_tmp_directories': [p.name for p in OUT.iterdir() if p.is_dir()],
          'runtime': {'node_binary': NODE, 'dependency_reuse': 'installed exact pngjs7.0.0 bytes copied into isolated source root'},
          'not_fresh_npm_install_or_pure_git_proof': True, 'network_browser_service_product_run': False}
(OUT / 'independent-runs.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'runs': [{'label': x['label'], 'test_exit': x['test_exit'], 'counts': x['counts'],
                            'observation_exit': x['observation_exit'], 'observations': x['observations']} for x in results],
                  'source_tmp_removed': report['source_tmp_removed'], 'remaining_tmp_directories': report['remaining_tmp_directories']}, ensure_ascii=False))
