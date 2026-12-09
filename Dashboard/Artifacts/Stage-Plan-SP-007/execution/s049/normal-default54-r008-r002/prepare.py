import datetime
import hashlib
import json
from pathlib import Path
import shutil
import sys
import tarfile
import tempfile

repo = Path.cwd()
output = Path(__file__).resolve().parent
previous = output.parent / 'normal-default54-r008-r001'
plan = json.loads((previous / 'input.json').read_text())
archive = Path(sys.argv[1])
expected_sha = sys.argv[2]
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
if digest(archive) != expected_sha:
    raise RuntimeError('C2_SNAPSHOT_DIGEST_MISMATCH')
with tarfile.open(repo / plan['archives'][2]['path']) as reference:
    expected_members = set(reference.getnames())
with tarfile.open(archive) as candidate:
    if set(candidate.getnames()) != expected_members or len(candidate.getnames()) != 14:
        raise RuntimeError('C2_SNAPSHOT_IDENTITY_MISMATCH')
plan['archives'].append({'path': str(archive), 'sha256': expected_sha})
owner = Path(tempfile.mkdtemp(prefix='s049-normal54-'))
tree = owner / 'source'
tree.mkdir()
try:
    for entry in plan['archives']:
        source = repo / entry['path']
        if digest(source) != entry['sha256']:
            raise RuntimeError('ARCHIVE_DIGEST_MISMATCH:' + entry['path'])
        with tarfile.open(source) as packed:
            for member in packed.getmembers():
                target = tree / member.name
                if not target.resolve().is_relative_to(tree.resolve()) or not member.isfile():
                    raise RuntimeError('UNSAFE_ARCHIVE_MEMBER:' + member.name)
                target.parent.mkdir(parents=True, exist_ok=True)
                with packed.extractfile(member) as stream:
                    target.write_bytes(stream.read())
                target.chmod(member.mode)
    for entry in plan['readonly_replay_inputs']:
        source = repo / entry['path']
        if digest(source) != entry['sha256']:
            raise RuntimeError('READONLY_INPUT_DIGEST_MISMATCH')
        target = tree / entry['path']
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    manifest_path = output.parent / 'production-map-refresh-repair-output-r001/production-source-manifest-r008.json'
    manifest = json.loads(manifest_path.read_text())
    for entry in manifest['files']:
        if digest(tree / entry['path']) != entry['sha256'] or digest(repo / entry['path']) != entry['sha256']:
            raise RuntimeError('PRODUCTION_SOURCE_DRIFT:' + entry['path'])
    with tarfile.open(archive) as packed:
        for member in packed.getmembers():
            if digest(tree / member.name) != digest(repo / member.name):
                raise RuntimeError('CURRENT_TEST_SOURCE_DRIFT:' + member.name)
    modules = repo / 'core/core-frontend/node_modules'
    if not modules.is_dir():
        raise RuntimeError('EXISTING_NODE_MODULES_REQUIRED')
    (tree / 'core/core-frontend/node_modules').symlink_to(modules, target_is_directory=True)
    plan.update(created_at=datetime.datetime.now(datetime.timezone.utc).isoformat(), tree=str(tree), temp_owner=str(owner), cwd=str(tree / 'core/core-frontend'))
    plan['argv'][-1] = str(output / 'suite-results')
    plan['claim'] = '固定r008、地图r003、正式oracle final-r002及最终C2完整14测试快照，经正常npm run test:quality默认54入口运行；原失败保留，运行结果不代替独立Validation或最终状态绑定'
    for entry in plan['expected_selected_entries']:
        target = tree / 'core/core-frontend' / entry['path']
        if 'source_sha256' in entry:
            entry['inventory_original_source_sha256'] = entry['source_sha256']
        entry['source_sha256'] = digest(target)
    (output / 'input.json').write_text(json.dumps(plan, ensure_ascii=False, indent=2) + '\n')
    shutil.copy2(previous / 'run.py', output / 'run.py')
    print(json.dumps({'prepared': True, 'files': sum(p.is_file() for p in tree.rglob('*') if 'node_modules' not in p.parts), 'production_sources': len(manifest['files']), 'tree': str(tree)}, ensure_ascii=False))
except BaseException:
    shutil.rmtree(owner)
    raise
