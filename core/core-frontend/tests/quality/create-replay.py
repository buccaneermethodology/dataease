#!/usr/bin/env python3
"""显式候选字节包与独立重放树；不安装、不读业务配置、不复制整个 Dashboard。"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


R005_INPUTS_SHA256 = '047c30814c2dbd96c081d040bbc299dd4518aa3458ab5190e9808884a253d54b'


def canonical_sha(value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(raw).hexdigest()


def validate_r005_inputs(repo, inputs):
    group = inputs.get('s049_r005_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_r005_inputs_v1':
        raise RuntimeError('R005_INPUT_SCHEMA')
    files = group.get('files')
    if not isinstance(files, list) or not files:
        raise RuntimeError('R005_INPUT_FILES_MISSING')
    paths = [row.get('path') for row in files if isinstance(row, dict)]
    if len(paths) != len(files) or any(not isinstance(name, str) for name in paths):
        raise RuntimeError('R005_INPUT_RECORD_INVALID')
    if len(set(paths)) != len(paths):
        raise RuntimeError('R005_INPUT_DUPLICATE_PATH')
    if canonical_sha(group) != R005_INPUTS_SHA256:
        raise RuntimeError('R005_INPUT_GROUP_OMISSION_OR_DRIFT')
    for row in files:
        source = repo / row['path']
        if not source.is_file() or source.is_symlink():
            raise RuntimeError('R005_INPUT_SOURCE_MISSING: ' + row['path'])
        if sha(source) != row['sha256']:
            raise RuntimeError('R005_INPUT_SOURCE_DRIFT: ' + row['path'])
    authority = Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049')
    materializer = authority / 'input-rebaseline-output-r001/materialize-r005.py'
    script = '\n'.join([
        'import importlib.util,json,pathlib,sys',
        'if sys.flags.optimize: raise RuntimeError("OPTIMIZED_PYTHON_FORBIDDEN")',
        'p=pathlib.Path(sys.argv[1])',
        'spec=importlib.util.spec_from_file_location("frozen_r005",p)',
        'module=importlib.util.module_from_spec(spec)',
        'spec.loader.exec_module(module)',
        'data,parent=module.read_package(p.parent.parent/"cases-r005.json")',
        'registry=module.materialize(data,parent)',
        'summary=module.validate(data,parent,registry)',
        'print(json.dumps({"registry":registry,"summary":summary},ensure_ascii=False))'
    ])
    child = subprocess.run([sys.executable, '-B', '-c', script, str(repo / materializer)],
                           cwd=repo, capture_output=True, text=True)
    if child.returncode:
        raise RuntimeError('R005_MATERIALIZER_EXECUTION: ' + child.stderr)
    materialized = json.loads(child.stdout)
    registry = materialized['registry']
    if (len(registry['cases']), len(registry['traces']),
            len(registry['materialized_fixtures'])) != (89, 733, 51):
        raise RuntimeError('R005_MATERIALIZED_DENOMINATOR')
    if canonical_sha(registry['traces']) != group['materialized_registry_sha256']:
        raise RuntimeError('R005_REGISTRY_CANONICAL_DRIFT')
    if canonical_sha(registry['materialized_fixtures']) != group['materialized_fixtures_sha256']:
        raise RuntimeError('R005_FIXTURES_CANONICAL_DRIFT')
    frozen_paths = [str(authority / name) for name in [
        'design-r003.md', 'cases-r004.json', 'cases-r005.json',
        'source-trace-r005.json', 'input-rebaseline-output-r001/materialize-r005.py'
    ]]
    derived = {
        'schema_version': 's049_derived_fixture_inputs_v1',
        'authority': 'cases-r005.json via frozen materialize-r005.py',
        'frozen': {name: sha(repo / name) for name in frozen_paths},
        'registry_sha256': group['materialized_registry_sha256'],
        'fixtures_sha256': group['materialized_fixtures_sha256'],
        'fixtures': [{'id': key, 'sha256': canonical_sha(value), 'value': value}
                     for key, value in registry['materialized_fixtures'].items()],
        'traces': [{key: trace[key] for key in ['id', 'case_id', 'fixture_id', 'fixture_sha256', 'argv']}
                   for trace in registry['traces']]
    }
    fixture_path = repo / group['derived_fixture_path']
    if not fixture_path.is_file() or fixture_path.is_symlink():
        raise RuntimeError('R005_DERIVED_FIXTURE_MISSING')
    if json.loads(fixture_path.read_text()) != derived:
        raise RuntimeError('R005_DERIVED_FIXTURE_REBUILD_DRIFT')
    return {'paths': paths, 'group_sha256': canonical_sha(group),
            'materializer': str(materializer), 'summary': materialized['summary'],
            'registry_sha256': group['materialized_registry_sha256'],
            'fixtures_sha256': group['materialized_fixtures_sha256'],
            'derived_fixture': {'path': group['derived_fixture_path'], 'sha256': sha(fixture_path),
                                'rebuilt_value_matches': True}}


S050_INPUTS_SHA256 = '9c79b5c4be28d819945e676ef34c6d555cb5d5b71d54344a653d3a5c773cd0e9'


def validate_s050_inputs(repo, inputs):
    group = inputs.get('s050_frozen_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s050_inputs_v1':
        raise RuntimeError('S050_INPUT_SCHEMA')
    if canonical_sha(group) != S050_INPUTS_SHA256:
        raise RuntimeError('S050_INPUT_GROUP_DRIFT')
    for row in group['files']:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S050_INPUT_UNSAFE_PATH')
        source = repo / relative
        if source.is_symlink() or not source.is_file() or sha(source) != row['sha256']:
            raise RuntimeError('S050_INPUT_BYTE_DRIFT: ' + row['path'])
    spec_path = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/cases-r002.json'
    spec = json.loads((repo / spec_path).read_text())
    ids = [row['id'] for key in ['cases', 'compatibility_cases', 'tool_cases',
                                'integration_cases', 'async_traces', 'controls'] for row in spec[key]]
    if ids != group['case_ids'] or len(ids) != 290 or len(set(ids)) != 290:
        raise RuntimeError('S050_CASE_IDENTITY_DRIFT')
    return {'paths': [row['path'] for row in group['files']],
            'group_sha256': canonical_sha(group), 'case_count': len(ids),
            'case_ids_match': True, 'raw_bytes_match': True}


S048_BINDING_GROUP_SHA256 = 'be47e58732e95d6eed351c485d78cb684e1c96a7653eca54e67d53ae4007faa0'


def validate_s048_source_binding_inputs(repo, inputs):
    group = inputs.get('s050_s048_source_binding_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s050_s048_source_binding_v1':
        raise RuntimeError('S048_BINDING_INPUT_SCHEMA')
    if canonical_sha(group) != S048_BINDING_GROUP_SHA256:
        raise RuntimeError('S048_BINDING_INPUT_GROUP_DRIFT')
    files = group['files']
    paths = [row['path'] for row in files]
    if len(paths) != 13 or len(set(paths)) != 13:
        raise RuntimeError('S048_BINDING_INPUT_IDENTITY')
    for row in files:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S048_BINDING_INPUT_UNSAFE_PATH')
        source = repo / relative
        if row.get('serialization') != 'raw_bytes' or source.is_symlink() or not source.is_file():
            raise RuntimeError('S048_BINDING_INPUT_MISSING: ' + row['path'])
        if sha(source) != row['sha256']:
            raise RuntimeError('S048_BINDING_INPUT_BYTE_DRIFT: ' + row['path'])
    script = """
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const root = process.argv[1]
const sha = value => createHash('sha256').update(value).digest('hex')
const parent = JSON.parse(await readFile(path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json')))
const original = { source: parent.source, readback: { path: 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json', sha256: 'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a' } }
const before = JSON.stringify(original)
const modulePath = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs')
const { resolveS048SourceBinding } = await import(pathToFileURL(modulePath))
const binding = await resolveS048SourceBinding(root, original)
assert.equal(JSON.stringify(original), before, 'S048_BINDING_PARENT_MUTATION')
assert.equal(binding.source.path, 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs')
assert.equal(binding.source.sha256, 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc')
for (const ref of binding.source_refs) assert.equal(sha(await readFile(path.join(root, ref.path))), ref.sha256)
console.log(JSON.stringify({ binding, tested_helper: { path: path.relative(root, modulePath), sha256: sha(await readFile(modulePath)) }, parent_unchanged: true, actual_refs_match: true }))
"""
    child = subprocess.run(['node', '--input-type=module', '-e', script, str(repo)],
                           cwd=repo, capture_output=True, text=True)
    if child.returncode:
        raise RuntimeError('S048_BINDING_RESOLVER_EXECUTION: ' + child.stderr)
    resolved = json.loads(child.stdout)
    return {'paths': paths, 'group_sha256': canonical_sha(group), 'file_count': len(files),
            'raw_bytes_match': True, 'actual_resolver': resolved}


S051_INPUTS_SHA256 = 'ee9225f410faafb04423571a5fac475549e1dbfd4b0ff605502458640d636976'


def validate_s051_inputs(repo, inputs):
    group = inputs.get('s051_frozen_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s051_inputs_v1':
        raise RuntimeError('S051_INPUT_SCHEMA')
    if canonical_sha(group) != S051_INPUTS_SHA256:
        raise RuntimeError('S051_INPUT_GROUP_DRIFT')
    for row in group['files']:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S051_INPUT_UNSAFE_PATH')
        source = repo / relative
        if source.is_symlink() or not source.is_file() or sha(source) != row['sha256']:
            raise RuntimeError('S051_INPUT_BYTE_DRIFT: ' + row['path'])
    spec = json.loads((repo / group['files'][1]['path']).read_text())
    ids = [row['case_id'] for row in spec['cases']]
    if ids != group['case_ids'] or len(ids) != 12:
        raise RuntimeError('S051_CASE_IDENTITY_DRIFT')
    return {'paths': [row['path'] for row in group['files']],
            'group_sha256': canonical_sha(group), 'case_families': len(ids),
            'raw_bytes_match': True}


S051_REPAIR_INPUTS_SHA256 = 'b1ba07184f9acbe48a5b4167c6e0bef95a234b49962ca1437f1e1890d96f1743'


def validate_s051_repair_inputs(repo, inputs):
    group = inputs.get('s051_repair_frozen_inputs_r001')
    if not isinstance(group, dict) or group.get('schema_version') != 'quality_replay_s051_repair_inputs_v1':
        raise RuntimeError('S051_REPAIR_INPUT_SCHEMA')
    if canonical_sha(group) != S051_REPAIR_INPUTS_SHA256:
        raise RuntimeError('S051_REPAIR_INPUT_GROUP_DRIFT')
    for row in group['files']:
        relative = Path(row['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('S051_REPAIR_INPUT_UNSAFE_PATH')
        source = repo / relative
        if source.is_symlink() or not source.is_file() or sha(source) != row['sha256']:
            raise RuntimeError('S051_REPAIR_INPUT_BYTE_DRIFT: ' + row['path'])
    spec = json.loads((repo / group['files'][0]['path']).read_text())
    ids = [row['id'] for row in spec['cases']]
    if ids != group['case_ids'] or len(ids) != 4:
        raise RuntimeError('S051_REPAIR_CASE_IDENTITY_DRIFT')
    return {'paths': [row['path'] for row in group['files']],
            'group_sha256': canonical_sha(group), 'repair_cases': len(ids),
            'original_s051_five_inputs_unchanged': True, 'raw_bytes_match': True}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--manifest-output', required=True, type=Path)
    parser.add_argument('--archive-output', required=True, type=Path)
    parser.add_argument('--node-modules', required=True, type=Path)
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[4]
    frontend = repo / 'core/core-frontend'
    inputs = json.loads((frontend / 'tests/quality/replay-inputs-r001.json').read_text())
    output = args.output.resolve()
    if output.exists():
        raise RuntimeError('重放目录必须原先不存在，不覆盖现有字节')
    dependencies = args.node_modules.resolve(strict=True)
    if not dependencies.is_dir():
        raise RuntimeError('必须显式提供已安装 node_modules')
    if inputs.get('schema_version') != 'quality_replay_inputs_v1':
        raise RuntimeError('未知重放输入schema')
    for target in [args.manifest_output, args.archive_output]:
        if target.exists():
            raise RuntimeError('输出文件必须原先不存在: ' + str(target))
    selected = set()
    for key in ['observed_fixture_paths', 'backend_sources_and_cases',
                's048_frozen_inputs_r001', 's048_dependency_evolution_inputs_r001',
                's049_frozen_inputs_r001', 's049_historical_inputs_r001']:
        values = inputs.get(key)
        if not isinstance(values, list) or not values:
            raise RuntimeError('缺少重放输入分组: ' + key)
        selected.update(values)
    s048_binding_validation = validate_s048_source_binding_inputs(repo, inputs)
    selected.update(s048_binding_validation['paths'])
    s050_validation = validate_s050_inputs(repo, inputs)
    selected.update(s050_validation['paths'])
    s051_validation = validate_s051_inputs(repo, inputs)
    selected.update(s051_validation['paths'])
    s051_repair_validation = validate_s051_repair_inputs(repo, inputs)
    selected.update(s051_repair_validation['paths'])
    r005_validation = validate_r005_inputs(repo, inputs)
    selected.update(r005_validation['paths'])
    selected.add(inputs['backend_baseline_manifest'])
    for name in selected:
        relative = Path(name)
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('重放输入必须是仓库相对路径: ' + name)
        source = repo / relative
        if not source.is_file() or source.is_symlink():
            raise RuntimeError('所需候选源缺失或为符号链接: ' + name)
    for prefix in ['src', 'tests']:
        for file in (frontend / prefix).rglob('*'):
            if file.is_file() and not file.is_symlink():
                if any(x in file.parts for x in ['node_modules', 'dist', 'target', '__pycache__']):
                    continue
                selected.add(str(file.relative_to(repo)))
    for file in [frontend / 'package.json', *frontend.glob('tsconfig*.json')]:
        selected.add(str(file.relative_to(repo)))
    tracked = set(subprocess.check_output(['git', 'ls-files', '-z'], cwd=repo).decode().split('\0'))
    records = []
    for name in sorted(selected):
        file = repo / name
        if not file.is_file() or file.is_symlink():
            raise RuntimeError('所需候选源缺失或为符号链接: ' + name)
        destination = output / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        source_hash = sha(file)
        shutil.copyfile(file, destination)
        if sha(destination) != source_hash or sha(file) != source_hash:
            raise RuntimeError('打包过程中候选源发生变化: ' + name)
        ignored = subprocess.run(['git', 'check-ignore', '-q', '--no-index', '--', name], cwd=repo).returncode == 0
        records.append({'path': name, 'sha256': source_hash, 'bytes': file.stat().st_size,
                        'tracked': name in tracked, 'ignored': ignored,
                        'source': 'tracked current workspace bytes (HEAD plus explicit candidate changes)' if name in tracked else 'explicit untracked/ignored candidate bytes'})
    s051_replay_validation = validate_s051_inputs(output, inputs)
    s051_repair_replay_validation = validate_s051_repair_inputs(output, inputs)
    r005_replay_validation = validate_r005_inputs(output, inputs)
    s050_replay_validation = validate_s050_inputs(output, inputs)
    s048_binding_replay_validation = validate_s048_source_binding_inputs(output, inputs)
    # The source archive contains bytes only; node_modules is a declared pre-existing dependency,
    # never a hidden fixture route back into the original workspace.
    with tarfile.open(args.archive_output, 'w:gz') as archive:
        for record in records:
            archive.add(output / record['path'], arcname=record['path'], recursive=False)
    (output / 'core/core-frontend/node_modules').symlink_to(dependencies, target_is_directory=True)
    dependency_versions = subprocess.check_output(['node', '-e', "const req=require('node:module').createRequire(require('node:path').join(process.argv[1],'.quality-replay.cjs'));console.log(JSON.stringify(Object.fromEntries(['esbuild','typescript','vue','@vue/compiler-sfc','pinia','lodash-es','@babel/parser'].map(x=>{const file=req.resolve(x+'/package.json');return [x,{version:req(file).version,package_json:file}]}))))", str(dependencies)], cwd=frontend).decode().strip()
    backend = json.loads((repo / inputs['backend_baseline_manifest']).read_text())
    jar = Path(backend['runtime_jar']['path'])
    if sha(jar) != backend['runtime_jar']['sha256']:
        raise RuntimeError('预备 jar 与已绑定基线不一致')
    support = Path(backend['support_classes'])
    classes = [{'path': str(p.relative_to(support)), 'sha256': sha(p)} for p in sorted(support.rglob('*.class'))]
    if not classes:
        raise RuntimeError('预备 support classes 不可用')
    report = {'schema_version': 'quality_candidate_package_v1', 'repo_head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=repo).decode().strip(),
              'replay_root': str(output), 'archive': {'path': str(args.archive_output.resolve()), 'sha256': sha(args.archive_output)},
              'selection': 'frontend src/tests/package/tsconfig current candidate bytes + enumerated actual fixtures + S048/S049/S050/S051 frozen inputs/materializers/parent cases and historical archive + backend source/case inputs',
              'files': records,
              'r005_dependency_validation': {'source': r005_validation, 'candidate': r005_replay_validation},
              's051_repair_dependency_validation': {'source': s051_repair_validation, 'candidate': s051_repair_replay_validation},
              's051_dependency_validation': {'source': s051_validation, 'candidate': s051_replay_validation},
              's050_dependency_validation': {'source': s050_validation, 'candidate': s050_replay_validation},
              's048_source_binding_validation': {'source': s048_binding_validation, 'candidate': s048_binding_replay_validation},
              'prepared_dependencies': {'node': subprocess.check_output(['node', '--version']).decode().strip(),
                                        'node_modules': str(dependencies), 'package_versions': {key: value['version'] for key, value in json.loads(dependency_versions).items()},
                                        'package_sources': json.loads(dependency_versions),
                                        'node_modules_note': '显式复用既有安装；仅包依赖，无原工作区fixture挂载。Node/esbuild等需兼容此环境，不宣称新机器无需准备。',
                                        'backend_runtime_jar': {'path': str(jar), 'sha256': sha(jar), 'delivered': False},
                                        'backend_support_classes': {'path': str(support), 'class_count': len(classes), 'classes': classes, 'delivered': False}},
              'backend_source_contract': {'sources_and_cases_available': all((output / p).is_file() for p in inputs['backend_sources_and_cases']), 'entries': inputs['backend_sources_and_cases'], 'runtime_note': 'jar/classes 为显式预备构建产物，不随源码候选自带。本脚本不运行后端；S053评估供应商数据库/权限。'}}
    args.manifest_output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'replay_root': str(output), 'files': len(records), 'archive_sha256': report['archive']['sha256'], 'backend_sources_and_cases_available': report['backend_source_contract']['sources_and_cases_available']}, ensure_ascii=False))


if __name__ == '__main__':
    main()
