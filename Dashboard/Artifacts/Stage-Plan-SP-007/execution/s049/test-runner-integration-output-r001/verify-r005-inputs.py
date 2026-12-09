#!/usr/bin/env python3
"""实际核对新增r005输入组及其重建负控，临时副本外保持只读。"""
import argparse
import copy
import importlib.util
import json
from pathlib import Path
import shutil
import sys
import tempfile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--report', required=True, type=Path)
    args = parser.parse_args()
    sys.dont_write_bytecode = True
    module_path = args.repo / 'core/core-frontend/tests/quality/create-replay.py'
    spec = importlib.util.spec_from_file_location('candidate_replay', module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    inputs = json.loads(module_path.with_name('replay-inputs-r001.json').read_text())
    valid = module.validate_r005_inputs(args.repo, inputs)
    records = []

    def reject(label, tree, value, fingerprint):
        try:
            module.validate_r005_inputs(tree, value)
        except RuntimeError as error:
            if fingerprint not in str(error):
                raise RuntimeError('错误来源不匹配: ' + label + ': ' + str(error)) from error
            records.append({'label': label, 'rejected': True, 'fingerprint': fingerprint})
        else:
            raise RuntimeError('负控意外成功: ' + label)

    mutations = []
    changed = copy.deepcopy(inputs)
    del changed['s049_r005_inputs_r001']
    mutations.append(('missing-group', changed, 'R005_INPUT_SCHEMA'))
    changed = copy.deepcopy(inputs)
    changed['s049_r005_inputs_r001']['schema_version'] = 'unknown'
    mutations.append(('unknown-schema', changed, 'R005_INPUT_SCHEMA'))
    changed = copy.deepcopy(inputs)
    changed['s049_r005_inputs_r001']['files'] = []
    mutations.append(('empty-files', changed, 'R005_INPUT_FILES_MISSING'))
    changed = copy.deepcopy(inputs)
    changed['s049_r005_inputs_r001']['files'].append(copy.deepcopy(changed['s049_r005_inputs_r001']['files'][0]))
    mutations.append(('duplicate-path', changed, 'R005_INPUT_DUPLICATE_PATH'))
    for label, operation in [
            ('omitted-file', lambda group: group['files'].pop()),
            ('wrong-source-path', lambda group: group['files'][0].update(path='unexpected/path')),
            ('wrong-file-hash', lambda group: group['files'][0].update(sha256='0' * 64)),
            ('registry-hash', lambda group: group.update(materialized_registry_sha256='0' * 64)),
            ('derived-path', lambda group: group.update(derived_fixture_path='unexpected/fixture.json'))]:
        changed = copy.deepcopy(inputs)
        operation(changed['s049_r005_inputs_r001'])
        mutations.append((label, changed, 'R005_INPUT_GROUP_OMISSION_OR_DRIFT'))
    for label, value, fingerprint in mutations:
        reject(label, args.repo, value, fingerprint)

    with tempfile.TemporaryDirectory(prefix='s049-r005-input-negative-') as folder:
        tree = Path(folder)
        group = inputs['s049_r005_inputs_r001']
        for name in [row['path'] for row in group['files']] + [group['derived_fixture_path']]:
            target = tree / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(args.repo / name, target)
        for label, name, missing in [
                ('missing-package', valid['paths'][2], True),
                ('source-drift', valid['paths'][2], False),
                ('missing-parent', valid['paths'][5], True),
                ('parent-drift', valid['paths'][5], False),
                ('missing-s048-readback', valid['paths'][6], True),
                ('s048-readback-drift', valid['paths'][6], False)]:
            target = tree / name
            original = target.read_bytes()
            try:
                if missing:
                    target.unlink()
                else:
                    target.write_bytes(original + b' ')
                reject(label, tree, inputs, 'R005_INPUT_SOURCE_MISSING' if missing else 'R005_INPUT_SOURCE_DRIFT')
            finally:
                target.write_bytes(original)
        fixture = tree / group['derived_fixture_path']
        original = fixture.read_bytes()
        try:
            fixture.unlink()
            reject('missing-derived', tree, inputs, 'R005_DERIVED_FIXTURE_MISSING')
        finally:
            fixture.write_bytes(original)
        for label in ['derived-schema', 'derived-value', 'derived-trace-binding']:
            changed = json.loads(original)
            if label == 'derived-schema':
                changed['schema_version'] = 'unknown'
            elif label == 'derived-value':
                changed['fixtures'][0]['value']['operator'] = 'injected'
            else:
                changed['traces'][0]['fixture_id'] = 'injected'
            try:
                fixture.write_text(json.dumps(changed, ensure_ascii=False))
                reject(label, tree, inputs, 'R005_DERIVED_FIXTURE_REBUILD_DRIFT')
            finally:
                fixture.write_bytes(original)
    report = {'optimized_python': bool(sys.flags.optimize), 'valid': valid, 'negative_controls': records}
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'optimized_python': report['optimized_python'], 'negative_controls_rejected': len(records),
                      'cases': valid['summary']['cases'], 'traces': valid['summary']['traces'],
                      'fixtures': valid['summary']['fixtures']}, ensure_ascii=False))


if __name__ == '__main__':
    main()
