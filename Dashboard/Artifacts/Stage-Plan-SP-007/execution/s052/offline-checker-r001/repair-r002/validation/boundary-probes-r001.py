"""独立最小反例，只在validation临时目录变异已核正控；不改冻结输入。"""
import copy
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
manifest = json.loads((BUSINESS / 'fixtures/fixture-manifest.json').read_text())
case = next(x for x in manifest['cases'] if x['case_id'] == 'S052-EVIDENCE/symbolic-csv/valid/normal')
with zipfile.ZipFile(BUSINESS / 'fixtures/wire-fixtures.zip') as archive:
    frozen = {n: archive.read(r['entry']) for n, r in case['inputs'].items()}


def edit(wire, key, fn):
    value = json.loads(wire[key])
    fn(value)
    wire[key] = json.dumps(value, ensure_ascii=False)


def bool_number_persist(events):
    cid = json.loads(frozen['fixture.json'])['component_ids'][0]
    edit(events['wire'][0], 'request', lambda x: x['canvasViewInfo'][cid]['customFilter']['items'][0]['dynamicTimeSetting'].__setitem__('relativeToCurrent', 0))
    def load(x):
        views = x['data']['canvasViewInfo']
        views = json.loads(views) if isinstance(views, str) else views
        views[cid]['customFilter']['items'][0]['dynamicTimeSetting']['relativeToCurrent'] = False
        x['data']['canvasViewInfo'] = views
    edit(events['wire'][1], 'body', load)


def unknown_amount_node(events):
    edit(events['wire'][2], 'request', lambda x: x['customFilter']['items'][0].__setitem__('type', 'S052-UNKNOWN-NODE'))
    events['marks'][0]['diagnostic']['source']['tree']['items'][0]['type'] = 'S052-UNKNOWN-NODE'


def unknown_shop_node(events):
    edit(events['wire'][2], 'request', lambda x: x['customFilter']['items'][1]['subTree']['items'][0].__setitem__('type', 'S052-UNKNOWN-NODE'))
    events['marks'][0]['diagnostic']['source']['tree']['items'][1]['subTree']['items'][0]['type'] = 'S052-UNKNOWN-NODE'


def missing_response_beats_http(events):
    events['wire'][0]['status'] = 500
    del events['wire'][2]['body']


def malformed_mapping_name(events):
    edit(events['wire'][2], 'body', lambda x: x['data']['data']['sourceFields'][0].__setitem__('originName', {'bad': True}))


mutations = [('baseline', lambda e: None, 0, '正控'),
             ('persist_bool_number', bool_number_persist, 1, '保存0与读取false并非同一完整JSON树'),
             ('unknown_amount_node_type', unknown_amount_node, 1, '窄合同不支持未知过滤节点类型'),
             ('unknown_shop_node_type', unknown_shop_node, 1, '窄合同不支持未知过滤节点类型'),
             ('missing_response_before_http', missing_response_beats_http, 2, '必需响应缺失是结构错误，先于HTTP业务拒绝'),
             ('malformed_mapping_name', malformed_mapping_name, None, '观察未声明形状的失败是否可靠；不预设新的产品oracle')]
results = []
for name, mutate, expected, why in mutations:
    events = json.loads(frozen['events.json'])
    mutate(events)
    for optimized in [False, True]:
        with tempfile.TemporaryDirectory(prefix='s052-boundary-', dir=OUT) as temporary:
            root = Path(temporary)
            for n, raw in frozen.items():
                (root / n).write_bytes(raw)
            (root / 'events.json').write_text(json.dumps(events, ensure_ascii=False))
            argv = [sys.executable] + (['-O'] if optimized else []) + [str(BUSINESS / 'evidence_check.py'), '--mode', 'symbolic-csv',
                    '--events', str(root / 'events.json'), '--csv', str(root / 'fixture.csv'), '--fixture', str(root / 'fixture.json')]
            run = subprocess.run(argv, cwd=root, env={'PATH': os.defpath, 'PYTHONDONTWRITEBYTECODE': '1'}, capture_output=True, text=True, timeout=15)
            try:
                output = json.loads(run.stdout if run.returncode == 0 else run.stderr)
            except ValueError:
                output = {'non_json_stderr': run.stderr[-1800:]}
            results.append({'probe': name, 'python_mode': 'O' if optimized else 'normal', 'expected_exit': expected,
                            'input_sha256': {n: hashlib.sha256((root / n).read_bytes()).hexdigest() for n in frozen},
                            'expected_basis': why, 'actual_exit': run.returncode, 'output': output,
                            'matches_expected': run.returncode == expected if expected is not None else None})
report = {'base_case': case['case_id'], 'input_mutations_only_in_validation': True, 'runs': results,
          'tmp_removed': not root.exists(), 'product_or_network': False}
(OUT / 'boundary-probes-r001.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps([{'probe': x['probe'], 'mode': x['python_mode'], 'exit': x['actual_exit'], 'expected': x['expected_exit'],
                   'reason': x['output'].get('reason'), 'classification': x['output'].get('classification')} for x in results], ensure_ascii=False))
