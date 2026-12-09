"""独立首轮实际反例的同字节回归，不改变r004冻结预期。"""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile


BUSINESS = Path(__file__).resolve().parents[1]
FIXTURES = BUSINESS / 'fixtures'
MANIFEST_SHA = '74d54d05c60cd99bca3accd849a146eda0bdf07890d53d52aa1f9d11b9d4075c'


class IndependentBoundaryTest(unittest.TestCase):
    def test_same_family_boundaries(self):
        manifest_bytes = (FIXTURES / 'boundary-manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(manifest_bytes).hexdigest(), MANIFEST_SHA)
        manifest = json.loads(manifest_bytes)
        base_case = next(case for case in manifest['cases'] if case['case_id'] == 'baseline')
        with zipfile.ZipFile(FIXTURES / 'boundary-fixtures.zip') as archive:
            base = {name: archive.read(source['entry']) for name, source in base_case['inputs'].items()}

        def edit(events, index, key, change):
            value = json.loads(events['wire'][index][key])
            change(value)
            events['wire'][index][key] = json.dumps(value, ensure_ascii=False)

        def edit_loaded_tree(value, change):
            views = value['data']['canvasViewInfo']
            views = json.loads(views) if isinstance(views, str) else views
            cid = json.loads(base['fixture.json'])['component_ids'][0]
            change(views[cid]['customFilter'])
            value['data']['canvasViewInfo'] = views

        def reverse_object_keys(tree):
            reversed_items = list(tree.items())[::-1]
            tree.clear()
            tree.update(reversed_items)

        cases = [('mark_bool_number', 1, 'MARK_QUERY_TREE_MISMATCH'),
                 ('unknown_branch_type', 1, 'FILTER_UNSUPPORTED'),
                 ('amount_extra_subtree', 1, 'FILTER_UNSUPPORTED'),
                 ('object_key_order_only', 0, None),
                 ('array_order_changed', 1, 'PERSISTED_TREE_MISMATCH'),
                 ('numeric_representation_equal', 0, None),
                 ('malformed_mapping_name', 1, 'FIELD_MAPPING_INVALID'),
                 ('bad_json_before_http', 2, 'INPUT_JSON_INVALID')]
        results = []
        for name, expected_exit, reason in cases:
            events = json.loads(base['events.json'])
            if name == 'mark_bool_number':
                edit(events, 2, 'request', lambda q: q['customFilter']['items'][0]['dynamicTimeSetting'].__setitem__('relativeToCurrent', 0))
                events['marks'][0]['diagnostic']['source']['tree']['items'][0]['dynamicTimeSetting']['relativeToCurrent'] = False
            elif name == 'unknown_branch_type':
                edit(events, 2, 'request', lambda q: q['customFilter']['items'][1].__setitem__('type', 'S052-UNKNOWN-NODE'))
                events['marks'][0]['diagnostic']['source']['tree']['items'][1]['type'] = 'S052-UNKNOWN-NODE'
            elif name == 'amount_extra_subtree':
                subtree = {'logic': 'or', 'items': []}
                edit(events, 2, 'request', lambda q: q['customFilter']['items'][0].__setitem__('subTree', subtree))
                events['marks'][0]['diagnostic']['source']['tree']['items'][0]['subTree'] = subtree
            elif name == 'object_key_order_only':
                edit(events, 1, 'body', lambda value: edit_loaded_tree(value, reverse_object_keys))
            elif name == 'array_order_changed':
                edit(events, 1, 'body', lambda value: edit_loaded_tree(value, lambda tree: tree['items'][1]['subTree']['items'][0]['enumValue'].reverse()))
            elif name == 'numeric_representation_equal':
                cid = json.loads(base['fixture.json'])['component_ids'][0]
                edit(events, 0, 'request', lambda value: value['canvasViewInfo'][cid]['customFilter']['items'][0]['dynamicTimeSetting'].__setitem__('relativeToCurrent', 0))
                edit(events, 1, 'body', lambda value: edit_loaded_tree(value, lambda tree: tree['items'][0]['dynamicTimeSetting'].__setitem__('relativeToCurrent', 0.0)))
            elif name == 'malformed_mapping_name':
                edit(events, 2, 'body', lambda value: value['data']['data']['sourceFields'][0].__setitem__('originName', {'bad': True}))
            else:
                events['wire'][0]['status'] = 500
                events['wire'][2]['body'] = '{not-json'
            for mode in ['normal', 'O']:
                with self.subTest(case=name, mode=mode), tempfile.TemporaryDirectory(prefix='s052-family-boundary-') as temporary:
                    root = Path(temporary)
                    for filename, data in base.items():
                        (root / filename).write_bytes(data)
                    (root / 'events.json').write_text(json.dumps(events, ensure_ascii=False), encoding='utf-8')
                    argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                            '--mode', 'symbolic-csv', '--events', str(root / 'events.json'), '--csv', str(root / 'fixture.csv'),
                            '--fixture', str(root / 'fixture.json')]
                    run = subprocess.run(argv, cwd=root, capture_output=True, text=True, encoding='utf-8', timeout=15,
                                         env={'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'PYTHONDONTWRITEBYTECODE': '1'})
                    result = json.loads(run.stdout if run.returncode == 0 else run.stderr)
                    results.append({'case': name, 'mode': mode, 'exit': run.returncode, 'reason': result.get('reason')})
                    self.assertEqual(run.returncode, expected_exit, run.stdout + run.stderr)
                    if reason:
                        self.assertIn(reason, result['reason'])
        self.assertEqual(len(results), 16)
        print(json.dumps({'same_family_boundary_invocations': len(results), 'results': results}))

    def test_independent_counterexamples(self):
        raw = (FIXTURES / 'boundary-manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(raw).hexdigest(), MANIFEST_SHA)
        manifest = json.loads(raw)
        self.assertEqual(hashlib.sha256((FIXTURES / 'boundary-fixtures.zip').read_bytes()).hexdigest(), manifest['archive_sha256'])
        results = []
        with zipfile.ZipFile(FIXTURES / 'boundary-fixtures.zip') as archive:
            for case in manifest['cases']:
                for mode in case['python_modes']:
                    with self.subTest(case=case['case_id'], mode=mode), tempfile.TemporaryDirectory(prefix='s052-boundary-regression-') as temporary:
                        root = Path(temporary)
                        for name, source in case['inputs'].items():
                            data = archive.read(source['entry'])
                            self.assertEqual(hashlib.sha256(data).hexdigest(), source['sha256'])
                            (root / name).write_bytes(data)
                        argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                                '--mode', 'symbolic-csv', '--events', str(root / 'events.json'),
                                '--csv', str(root / 'fixture.csv'), '--fixture', str(root / 'fixture.json')]
                        run = subprocess.run(argv, cwd=root, capture_output=True, text=True, encoding='utf-8', timeout=15,
                                             env={'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'PYTHONDONTWRITEBYTECODE': '1'})
                        result = json.loads(run.stdout if run.returncode == 0 else run.stderr)
                        results.append({'case': case['case_id'], 'mode': mode, 'exit': run.returncode, 'reason': result.get('reason')})
                        self.assertEqual(run.returncode, case['expected_exit'], run.stdout + run.stderr)
                        self.assertEqual(result['classification'], {0: 'pass', 1: 'evidence_rejected', 2: 'input_error'}[case['expected_exit']])
        self.assertEqual(len(results), 10)
        print(json.dumps({'independent_boundary_invocations': len(results), 'results': results}))


if __name__ == '__main__':
    unittest.main()
