"""结构输入错误与可读业务证据错误的优先级回归。"""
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
MANIFEST_SHA = '9bfd2a5660568943d39b70036befee61c45d79e7a46536aabb2a18ee878505a2'


class PriorityTest(unittest.TestCase):
    def invoke(self, files, mode, expected, label, observations):
        with tempfile.TemporaryDirectory(prefix='s052-priority-regression-') as temporary:
            root = Path(temporary)
            for name, data in files.items():
                (root / name).write_bytes(data)
            argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                    '--mode', 'symbolic-csv', '--events', str(root / 'events.json'), '--csv', str(root / 'fixture.csv'),
                    '--fixture', str(root / 'fixture.json')]
            run = subprocess.run(argv, cwd=root, capture_output=True, text=True, encoding='utf-8', timeout=15,
                                 env={'PATH': os.defpath, 'LANG': 'en_US.UTF-8', 'TZ': 'UTC', 'PYTHONDONTWRITEBYTECODE': '1'})
            result = json.loads(run.stdout if run.returncode == 0 else run.stderr)
            observations.append({'case': label, 'mode': mode, 'exit': run.returncode, 'reason': result.get('reason')})
            self.assertEqual(run.returncode, expected, run.stdout + run.stderr)
            self.assertEqual(result['classification'], {1: 'evidence_rejected', 2: 'input_error'}[expected])

    def test_independent_priority_cases(self):
        raw = (FIXTURES / 'priority-manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(raw).hexdigest(), MANIFEST_SHA)
        manifest = json.loads(raw)
        self.assertEqual(hashlib.sha256((FIXTURES / 'priority-fixtures.zip').read_bytes()).hexdigest(), manifest['archive_sha256'])
        observations = []
        with zipfile.ZipFile(FIXTURES / 'priority-fixtures.zip') as archive:
            for case in manifest['cases']:
                files = {name: archive.read(source['entry']) for name, source in case['inputs'].items()}
                for name, data in files.items():
                    self.assertEqual(hashlib.sha256(data).hexdigest(), case['inputs'][name]['sha256'])
                for mode in case['python_modes']:
                    with self.subTest(case=case['case_id'], mode=mode):
                        self.invoke(files, mode, case['expected_exit'], case['case_id'], observations)
        self.assertEqual(len(observations), 12)
        print(json.dumps({'independent_priority_invocations': len(observations), 'results': observations}))

    def test_priority_family(self):
        raw = (FIXTURES / 'boundary-manifest.json').read_bytes()
        self.assertEqual(hashlib.sha256(raw).hexdigest(), '74d54d05c60cd99bca3accd849a146eda0bdf07890d53d52aa1f9d11b9d4075c')
        manifest = json.loads(raw)
        base_case = next(case for case in manifest['cases'] if case['case_id'] == 'baseline')
        with zipfile.ZipFile(FIXTURES / 'boundary-fixtures.zip') as archive:
            base = {name: archive.read(source['entry']) for name, source in base_case['inputs'].items()}
        cases = [('page_error_only', 1), ('capture_error_only', 1), ('capture_bad_request_json', 2),
                 ('capture_bad_load_canvas_json', 2), ('http_bad_save_canvas_json', 2),
                 ('missing_metadata_field_id', 1), ('missing_filter_field_id', 1), ('invalid_representative_id', 1)]
        observations = []
        for name, expected in cases:
            events = json.loads(base['events.json'])
            if name == 'page_error_only':
                events['pageErrors'] = ['S052-PAGE-ERROR']
            elif name == 'capture_error_only':
                events['errors'] = ['S052-CAPTURE-ERROR']
            elif name == 'capture_bad_request_json':
                events['pageErrors'] = ['S052-PAGE-ERROR']
                events['wire'][2]['request'] = '{bad-json'
            elif name == 'capture_bad_load_canvas_json':
                events['errors'] = ['S052-CAPTURE-ERROR']
                body = json.loads(events['wire'][1]['body'])
                body['data']['canvasViewInfo'] = '{bad-json'
                events['wire'][1]['body'] = json.dumps(body)
            elif name == 'http_bad_save_canvas_json':
                events['wire'][0]['status'] = 500
                request = json.loads(events['wire'][0]['request'])
                request['canvasViewInfo'] = '{bad-json'
                events['wire'][0]['request'] = json.dumps(request)
            elif name == 'missing_metadata_field_id':
                body = json.loads(events['wire'][2]['body'])
                for group in ['sourceFields', 'fields', 'detailFields']:
                    for field in body['data']['data'][group]:
                        if field.get('originName') == 'amount':
                            field.pop('id', None)
                events['wire'][2]['body'] = json.dumps(body)
            elif name == 'missing_filter_field_id':
                request = json.loads(events['wire'][2]['request'])
                request['customFilter']['items'][0]['fieldId'] = None
                events['wire'][2]['request'] = json.dumps(request)
                events['marks'][0]['diagnostic']['source']['tree']['items'][0]['fieldId'] = None
            else:
                body = json.loads(events['wire'][2]['body'])
                data = body['data']['data']
                fields = data['sourceFields'] + data['fields'] + data['detailFields']
                key = next(field['dataeaseName'] for field in fields if field['originName'] == 'id')
                data['tableRow'][0]['details'][0][key] = False
                events['wire'][2]['body'] = json.dumps(body)
            files = {**base, 'events.json': json.dumps(events, ensure_ascii=False).encode('utf-8')}
            for mode in ['normal', 'O']:
                with self.subTest(case=name, mode=mode):
                    self.invoke(files, mode, expected, name, observations)
        self.assertEqual(len(observations), 16)
        print(json.dumps({'priority_family_invocations': len(observations), 'results': observations}))


if __name__ == '__main__':
    unittest.main()
