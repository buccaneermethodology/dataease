#!/usr/bin/env python3
"""校验旧完整包并只叠加八路径修复，不安装依赖。"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import tarfile


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract_verified(archive, records, output):
    seen = set()
    with tarfile.open(archive, 'r:gz') as source:
        for member in source:
            name = PurePosixPath(member.name)
            if (member.name not in records or member.name in seen or
                    name.is_absolute() or '..' in name.parts or not member.isfile()):
                raise RuntimeError('归档成员不匹配或路径不安全: ' + member.name)
            raw = source.extractfile(member).read()
            if hashlib.sha256(raw).hexdigest() != records[member.name]:
                raise RuntimeError('归档成员摘要不匹配: ' + member.name)
            target = output.joinpath(*name.parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
            seen.add(member.name)
    if seen != set(records):
        raise RuntimeError('归档遗漏候选成员')


def main():
    parser = argparse.ArgumentParser()
    for name in ['base-archive', 'base-manifest', 'overlay-archive', 'overlay-manifest',
                 'output', 'node-modules']:
        parser.add_argument('--' + name, required=True, type=Path)
    args = parser.parse_args()
    manifest = json.loads(args.overlay_manifest.read_text())
    if manifest.get('schema_version') != 's049_runner_overlay_v1':
        raise RuntimeError('未知overlay schema')
    for file, key in [(args.base_archive, 'base_archive'),
                      (args.base_manifest, 'base_manifest'),
                      (args.overlay_archive, 'overlay_archive')]:
        if sha(file) != manifest[key]['sha256']:
            raise RuntimeError('输入摘要不匹配: ' + key)
    if args.output.exists():
        raise RuntimeError('overlay输出目录必须原先不存在')
    dependencies = args.node_modules.resolve(strict=True)
    if not dependencies.is_dir():
        raise RuntimeError('node_modules依赖不可用')
    base = json.loads(args.base_manifest.read_text())
    before = {row['path']: row['sha256'] for row in base['files']}
    extract_verified(args.base_archive, before, args.output)
    for row in manifest['files']:
        if row['before_sha256'] != before.get(row['path']):
            raise RuntimeError('修前八路径与完整基线不一致: ' + row['path'])
    after = {row['path']: row['after_sha256'] for row in manifest['files']}
    extract_verified(args.overlay_archive, after, args.output)
    expected = {**before, **after}
    for name, expected_sha in expected.items():
        if sha(args.output / name) != expected_sha:
            raise RuntimeError('重建结果摘要不匹配: ' + name)
    (args.output / 'core/core-frontend/node_modules').symlink_to(dependencies, target_is_directory=True)
    print(json.dumps({'root': str(args.output.resolve()), 'verified_files': len(expected),
                      'overlay_files': len(after), 'other_baseline_files': len(before) - len(after),
                      'dependency_source': str(dependencies)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
