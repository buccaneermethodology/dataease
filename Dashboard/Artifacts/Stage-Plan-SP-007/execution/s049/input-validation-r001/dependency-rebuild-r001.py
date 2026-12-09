"""从独立r004物化结果补足冻结registry要求的两份输入。"""
import argparse
import hashlib
import json
from pathlib import Path

AUTHORITY = Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049')
READBACK_SHA = 'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(value):
    return sha(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--tree', type=Path, required=True)
    parser.add_argument('--materialized-r004', type=Path, required=True)
    parser.add_argument('--s048-readback', type=Path, required=True)
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    registry = json.loads(args.materialized_r004.read_text())
    if canonical(registry['traces']) != registry['materialized_registry_sha256']:
        raise RuntimeError('独立registry摘要不匹配')
    if canonical(registry['materialized_fixtures']) != registry['materialized_fixtures_sha256']:
        raise RuntimeError('独立fixture摘要不匹配')
    if len(registry['traces']) != 733 or len(registry['materialized_fixtures']) != 50:
        raise RuntimeError('独立r004分母不匹配')
    frozen = {str(AUTHORITY/name): sha((args.tree/AUTHORITY/name).read_bytes()) for name in [
        'design-r003.md', 'cases-r004.json', 'source-trace-r004.json',
        'design-minor-output-r001/materialize-r004.py'
    ]}
    derived = {
        'schema_version': 's049_derived_fixture_inputs_v1',
        'registry_sha256': registry['materialized_registry_sha256'],
        'fixtures_sha256': registry['materialized_fixtures_sha256'],
        'fixtures': [{'id': key, 'value': value} for key, value in registry['materialized_fixtures'].items()],
        'frozen': frozen,
        'traces': [{key: trace[key] for key in ['id', 'case_id', 'fixture_id', 'fixture_sha256', 'argv']}
                   for trace in registry['traces']]
    }
    readback = args.s048_readback.read_bytes()
    if sha(readback) != READBACK_SHA:
        raise RuntimeError('S048计数读回摘要不匹配')
    targets = {
        args.tree/'core/core-frontend/tests/quality/s049-paste-reliability/fixtures-r001.json':
            (json.dumps(derived, ensure_ascii=False, indent=2)+'\n').encode(),
        args.tree/AUTHORITY/'s048-final-count-readback-r001.json': readback
    }
    rows = []
    for target, raw in targets.items():
        if target.exists() and target.read_bytes() != raw:
            raise RuntimeError('已存在的派生输入不同，保留原件: '+str(target))
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(raw)
        rows.append({'path': str(target.relative_to(args.tree)), 'sha256': sha(raw)})
    args.report.write_text(json.dumps({'files': rows, 'derived_registry_sha256': derived['registry_sha256'],
                                      'derived_fixtures_sha256': derived['fixtures_sha256'],
                                      'mutable_builder_fixtures_used': False}, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps({'supplemented': len(rows), 'all_source_constraints_checked': True}))


if __name__ == '__main__':
    main()
