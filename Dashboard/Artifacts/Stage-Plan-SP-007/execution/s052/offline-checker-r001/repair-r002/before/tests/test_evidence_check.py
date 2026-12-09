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
MANIFEST_SHA = '8d06fd81e2ed4757ef2e87f05b6330f560256434892e200cd3abea0e2a2d066e'
ORACLE_SHA = '126e3af73d2f97d9477304028b1503725b81aa9ad0f71641efe535a9dba05162'


class EvidenceContractTest(unittest.TestCase):
    def test_selection_cannot_remove_required_coverage(self):
        manifest_bytes = (FIXTURES / 'fixture-manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(manifest_bytes).hexdigest(), MANIFEST_SHA)
        manifest = json.loads(manifest_bytes)
        case = next(c for c in manifest['cases'] if c['case_id'] == 'S052-EVIDENCE/map-stable/valid/normal')
        with zipfile.ZipFile(FIXTURES / 'wire-fixtures.zip') as archive:
            inputs = {name: archive.read(source['entry']) for name, source in case['inputs'].items()}
        mutations = ['remove_flow_mark', 'disable_flow_aggregate', 'one_component', 'non_object_mark', 'non_string_shop']
        observations = []
        for mutation in mutations:
            for mode in ['normal', 'O']:
                with self.subTest(mutation=mutation, mode=mode), tempfile.TemporaryDirectory(prefix='s052-selection-') as temporary:
                    root = Path(temporary)
                    for name, data in inputs.items():
                        (root / name).write_bytes(data)
                    selection = json.loads(inputs['fixture.json'])
                    if mutation == 'remove_flow_mark':
                        selection['marks'].pop(1)
                    elif mutation == 'disable_flow_aggregate':
                        selection['marks'][1]['check_aggregate'] = False
                    elif mutation == 'one_component':
                        selection['component_ids'].pop()
                    elif mutation == 'non_object_mark':
                        selection['marks'].append(None)
                    else:
                        selection['allowed_shops'].append({})
                    (root / 'fixture.json').write_text(json.dumps(selection), encoding='utf-8')
                    argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                            '--mode', 'map-stable', '--events', str(root / 'events.json'), '--csv', str(root / 'fixture.csv'),
                            '--fixture', str(root / 'fixture.json')]
                    run = subprocess.run(argv, cwd=root, capture_output=True, text=True, encoding='utf-8', timeout=15,
                                         env={'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'PYTHONDONTWRITEBYTECODE': '1'})
                    self.assertEqual(run.returncode, 2, run.stdout + run.stderr)
                    self.assertEqual(json.loads(run.stderr)['classification'], 'input_error')
                    observations.append({'mutation': mutation, 'mode': mode, 'exit': run.returncode})
        self.assertEqual(len(observations), 10)
        print(json.dumps({'selection_guard_invocations': len(observations), 'results': observations}))

    def test_frozen_contract_matrix(self):
        manifest_bytes = (FIXTURES / 'fixture-manifest.json').read_bytes()
        oracle_bytes = (FIXTURES / 'fixture-oracle.json').read_bytes()
        self.assertEqual(hashlib.sha256(manifest_bytes).hexdigest(), MANIFEST_SHA)
        self.assertEqual(hashlib.sha256(oracle_bytes).hexdigest(), ORACLE_SHA)
        manifest = json.loads(manifest_bytes)
        oracle = {c['case_id']: c for c in json.loads(oracle_bytes)['positive_input_checks']}
        archive_bytes = (FIXTURES / 'wire-fixtures.zip').read_bytes()
        self.assertEqual(hashlib.sha256(archive_bytes).hexdigest(), manifest['archive']['sha256'])
        observations = []
        modes_by_input = {}
        with zipfile.ZipFile(FIXTURES / 'wire-fixtures.zip') as archive:
            for case in manifest['cases']:
                modes = [case['python_mode']] if 'python_mode' in case else case['python_modes']
                for mode in modes:
                    with self.subTest(case=case['case_id'], mode=mode), tempfile.TemporaryDirectory(prefix='s052-evidence-test-') as temporary:
                        root = Path(temporary)
                        for name, source in case['inputs'].items():
                            if source.get('absent'):
                                self.assertFalse((root / name).exists())
                                continue
                            data = archive.read(source['entry'])
                            self.assertEqual(len(data), source['bytes'])
                            self.assertEqual(hashlib.sha256(data).hexdigest(), source['sha256'])
                            (root / name).write_bytes(data)
                        argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                                '--mode', case['case_id'].split('/')[1], '--events', str(root / 'events.json'),
                                '--csv', str(root / 'fixture.csv'), '--fixture', str(root / 'fixture.json')]
                        run = subprocess.run(argv, cwd=root, capture_output=True, text=True, encoding='utf-8', timeout=15,
                                             env={'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'PYTHONDONTWRITEBYTECODE': '1'})
                        output = run.stdout if run.returncode == 0 else run.stderr
                        try:
                            result = json.loads(output)
                        except ValueError:
                            self.fail('CLI未返回业务结果：' + output[-1500:])
                        observations.append({'case_id': case['case_id'], 'mode': mode, 'exit': run.returncode,
                                             'classification': result.get('classification'), 'reason': result.get('reason')})
                        self.assertEqual(run.returncode, case['expected_exit'], output)
                        self.assertEqual(result['classification'], case['expected_classification'], output)
                        key = json.dumps(case['inputs'], sort_keys=True)
                        if key in modes_by_input:
                            self.assertEqual(result, modes_by_input[key], '同字节normal/-O结果不同')
                        else:
                            modes_by_input[key] = result
                        if case['expected_exit'] == 0:
                            oid = case['case_id'][:-1] + 'normal' if case['case_id'].endswith('/O') else case['case_id']
                            expected = oracle[oid]
                            self.assertEqual([[p['save_wire'], p['load_wire']] for p in result['save_load_pairs']], expected['save_load_indices'])
                            actual = {q['wire_index']: q for q in result['query_checks']}
                            expected_queries = expected.get('all_matching_symbolic_query_expectations', expected['query_expectations'])
                            self.assertEqual(set(actual), {q.get('wire_index', q.get('query_index')) for q in expected_queries})
                            for query in expected_queries:
                                index = query.get('wire_index', query.get('query_index'))
                                self.assertEqual(actual[index]['groups'], query['expected_groups'])
                                if 'expected_representatives' in query:
                                    self.assertEqual(actual[index]['representatives'], [{'id': p['id'], 'shop': p['shop']} for p in query['expected_representatives']])
                        elif case.get('expected_rejection_family'):
                            family = case['expected_rejection_family']
                            if '/unmatched_mark/' in case['case_id']:
                                # PR3-N01：排他窗口同时缺load/query，只接受这两种相关原因。
                                self.assertIn(result['reason'], ['SAVE_LOAD_PAIR_MISSING', 'MARK_QUERY_MISSING'])
                            else:
                                self.assertIn(family, result['reason'])
        self.assertEqual(len(observations), 94)
        print(json.dumps({'matrix_invocations': len(observations), 'results': observations}, ensure_ascii=False))


if __name__ == '__main__':
    unittest.main()
