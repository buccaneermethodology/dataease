#!/usr/bin/env python3
"""显式候选字节包与独立重放树；不安装、不读业务配置、不复制整个 Dashboard。"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tarfile


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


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
              'selection': 'frontend src/tests/package/tsconfig current candidate bytes + enumerated actual fixtures + S048/S049 frozen inputs/materializers/parent cases and historical archive + backend source/case inputs',
              'files': records,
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
