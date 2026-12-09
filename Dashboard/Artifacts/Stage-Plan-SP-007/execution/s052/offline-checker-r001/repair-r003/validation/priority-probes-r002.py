"""B03必要同类残余及本轮窄CSV/metadata变更，不扩任意格式穷尽。"""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

OUT = Path(__file__).resolve().parent
BUSINESS = Path('core/core-frontend/tests/quality/s052-tooling/business').resolve()
manifest = json.loads((BUSINESS / 'fixtures/boundary-manifest.json').read_text())
base_case = next(x for x in manifest['cases'] if x['case_id'] == 'baseline')
with zipfile.ZipFile(BUSINESS / 'fixtures/boundary-fixtures.zip') as archive:
    base = {n: archive.read(r['entry']) for n, r in base_case['inputs'].items()}
results = []
for name in ['business_code_then_missing_response', 'wrong_resource_then_missing_response',
             'page_error_then_missing_response', 'capture_error_then_bad_json',
             'csv_missing_column', 'metadata_encoded_object']:
    e = json.loads(base['events.json'])
    files = dict(base)
    expected = 2
    if name == 'business_code_then_missing_response':
        body = json.loads(e['wire'][0]['body'])
        body['code'] = 1
        e['wire'][0]['body'] = json.dumps(body, ensure_ascii=False)
        del e['wire'][2]['body']
    elif name == 'wrong_resource_then_missing_response':
        request = json.loads(e['wire'][0]['request'])
        request['id'] = 'S052-WRONG-RESOURCE'
        e['wire'][0]['request'] = json.dumps(request, ensure_ascii=False)
        del e['wire'][2]['body']
    elif name == 'page_error_then_missing_response':
        e['pageErrors'] = ['S052-CAPTURE-PAGE-ERROR']
        del e['wire'][2]['body']
    elif name == 'capture_error_then_bad_json':
        e['errors'] = ['S052-CAPTURE-ERROR']
        e['wire'][2]['body'] = '{bad-json'
    elif name == 'csv_missing_column':
        files['fixture.csv'] = files['fixture.csv'].replace(b'id,date,shop,amount', b'id,date,shop,OTHER', 1)
    else:
        expected = 1
        body = json.loads(e['wire'][2]['body'])
        body['data']['data']['sourceFields'][0]['dataeaseName'] = {'bad': True}
        e['wire'][2]['body'] = json.dumps(body, ensure_ascii=False)
    files['events.json'] = json.dumps(e, ensure_ascii=False).encode()
    for mode in ['normal', 'O']:
        with tempfile.TemporaryDirectory(prefix='s052-priority-', dir=OUT) as temporary:
            root = Path(temporary)
            for n, raw in files.items():
                (root / n).write_bytes(raw)
            argv = [sys.executable] + (['-O'] if mode == 'O' else []) + [str(BUSINESS / 'evidence_check.py'),
                    '--mode', 'symbolic-csv', '--events', str(root / 'events.json'), '--csv', str(root / 'fixture.csv'),
                    '--fixture', str(root / 'fixture.json')]
            run = subprocess.run(argv, cwd=root, capture_output=True, text=True, timeout=15,
                                 env={'PATH': os.defpath, 'PYTHONDONTWRITEBYTECODE': '1'})
            output = json.loads(run.stdout if run.returncode == 0 else run.stderr)
            results.append({'probe': name, 'mode': mode, 'input_sha256': {n: hashlib.sha256(raw).hexdigest() for n, raw in files.items()},
                            'expected_exit': expected, 'actual_exit': run.returncode, 'output': output})
report = {'base_case': 'boundary/baseline', 'runs': results, 'tmp_removed': not root.exists(), 'product_or_network': False}
(OUT / 'priority-probes-r002.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps([{'probe': r['probe'], 'mode': r['mode'], 'expected': r['expected_exit'], 'actual': r['actual_exit'],
                   'reason': r['output'].get('reason')} for r in results], ensure_ascii=False))
