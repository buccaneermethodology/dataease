"""独立审查数据探针：只核冻结输入与具体预期；不调用作者脚本或待测 checker。"""
from pathlib import Path
from decimal import Decimal as D
import collections
import csv
import hashlib
import io
import json
import zipfile

B = Path(__file__).resolve().parent.parent
M = json.loads((B / 'wire/fixture-manifest.json').read_text())
Z = zipfile.ZipFile(B / 'wire/wire-fixtures.zip')
CASES = {c['case_id']: c for c in M['cases']}
O = json.loads((B / 'wire/fixture-oracle.json').read_text())
REPORT = {'purpose': '独立冻结输入/具体oracle数据复核，非UUT执行或GREEN', 'positives': [], 'negative_input_deltas': []}


def obj(x):
    return json.loads(x) if isinstance(x, str) else x


def load(c):
    return (json.loads(Z.read(c['inputs']['events.json']['entry'])),
            list(csv.DictReader(io.StringIO(Z.read(c['inputs']['fixture.csv']['entry']).decode('utf-8-sig')))),
            json.loads(Z.read(c['inputs']['fixture.json']['entry'])))


def query_values(w, rows, fixture):
    q = obj(w['request'])
    r = obj(w['body'])
    data = r['data']['data']
    mapping = {}
    for k in ['sourceFields', 'fields', 'detailFields']:
        for f in data.get(k, []):
            name, key = f['originName'], f['dataeaseName']
            if name in mapping and mapping[name] != key:
                raise ValueError('positive has ambiguous field mapping')
            mapping[name] = key
    threshold = q['customFilter']['items'][0]['value']
    shops = q['customFilter']['items'][1]['subTree']['items'][0]['enumValue']
    if shops != fixture['allowed_shops']:
        raise ValueError('positive shop declaration drift')
    eligible = [x for x in rows if D(x['amount']) > D(threshold) and x['shop'] in shops]
    names = ['longitude', 'latitude'] + (['end_longitude', 'end_latitude'] if q['type'] == 'flow-map' else [])
    expected = collections.defaultdict(D)
    for x in eligible:
        expected[tuple(D(x[n]) for n in names)] += D(x['amount'])
    actual = {}
    representatives = []
    for row in data['tableRow']:
        key = tuple(D(str(row[mapping[n]])) for n in names)
        if key in actual:
            raise ValueError('positive duplicate group')
        actual[key] = D(str(row[mapping['amount']]))
        if q['type'] == 'symbolic-map':
            if len(row['details']) != 1:
                raise ValueError('positive representative count')
            rep = row['details'][0]
            rid = str(rep[mapping['id']])
            source = next(x for x in eligible if x['id'] == rid)
            if tuple(D(source[n]) for n in names) != key or rep[mapping['shop']] != source['shop']:
                raise ValueError('positive representative identity')
            if D(str(rep[mapping['amount']])) != expected[key]:
                raise ValueError('positive representative aggregate')
            representatives.append({'id': rid, 'shop': source['shop'], 'longitude': source['longitude'],
                                    'latitude': source['latitude'], 'aggregate_amount': str(expected[key])})
    if actual != expected:
        raise ValueError('positive CSV mismatch')
    return {'threshold': threshold,
            'groups': [{**dict(zip(names, map(str, key))), 'amount': str(value)} for key, value in sorted(expected.items())],
            'total': str(sum(expected.values(), D(0))), 'representatives': representatives}


for oracle in O['positive_input_checks']:
    c = CASES[oracle['case_id']]
    e, rows, f = load(c)
    item = {'case_id': c['case_id'], 'paired_windows': [], 'queries': []}
    for name, sha in oracle['source_bytes_sha256'].items():
        if hashlib.sha256(Z.read(c['inputs'][name]['entry'])).hexdigest() != sha:
            raise ValueError('positive oracle input digest')
    start = 0
    for mark_spec, pair in zip(f['marks'], oracle['save_load_indices']):
        mark = next(x for x in e['marks'] if x['name'] == mark_spec['name'])
        end = mark['wireEnd']
        si, li = pair
        if not start <= si < li < end:
            raise ValueError('positive window order')
        save, saved, request_load, loaded = (obj(e['wire'][si]['request']), obj(e['wire'][si]['body']),
                                             obj(e['wire'][li]['request']), obj(e['wire'][li]['body']))
        if not save['id'] == request_load['id'] == loaded['data']['id'] == f['resource_id']:
            raise ValueError('positive resource identity')
        sv, lv = obj(save['canvasViewInfo']), obj(loaded['data']['canvasViewInfo'])
        if any(sv[x]['customFilter'] != lv[x]['customFilter'] for x in f['component_ids']):
            raise ValueError('positive persisted tree')
        matching = []
        for i in range(li + 1, end):
            w = e['wire'][i]
            if 'chartData/getData' not in w.get('original', w.get('url', '')):
                continue
            q = obj(w['request'])
            if q['id'] == mark_spec['chart_id'] and q['type'] == mark_spec['type']:
                matching.append(i)
        qi = matching[-1]
        q, response = obj(e['wire'][qi]['request']), obj(e['wire'][qi]['body'])
        if not q['sceneId'] == response['data']['sceneId'] == f['resource_id']:
            raise ValueError('positive query resource')
        if not q['tableId'] == response['data']['tableId'] == f['dataset_id']:
            raise ValueError('positive query dataset')
        if q['customFilter'] != mark['diagnostic']['source']['tree'] or mark['diagnostic']['clipboard'] is not None:
            raise ValueError('positive mark tree or clipboard')
        item['paired_windows'].append({'mark': mark_spec['name'], 'save': si, 'load': li, 'last_query': qi})
        start = end
    for expected in oracle['query_expectations']:
        values = query_values(e['wire'][expected['query_index']], rows, f)
        if values['groups'] != expected['expected_groups'] or D(values['total']) != D(expected['expected_total']):
            raise ValueError('positive frozen query expectation mismatch')
        item['queries'].append({'index': expected['query_index'], 'total': values['total']})
    item['all_symbolic_queries'] = []
    for expected in oracle.get('all_matching_symbolic_query_expectations', []):
        values = query_values(e['wire'][expected['wire_index']], rows, f)
        if values['groups'] != expected['expected_groups'] or values['representatives'] != expected['expected_representatives']:
            raise ValueError('positive all symbolic query expectation mismatch')
        item['all_symbolic_queries'].append({'index': expected['wire_index'], 'total': values['total']})
    REPORT['positives'].append(item)

for mode in ['symbolic-csv', 'map-stable']:
    good, _, _ = load(CASES[f'S052-EVIDENCE/{mode}/valid/normal'])
    for mutation in ['wrong_order', 'missing_response', 'wrong_load_resource']:
        bad, _, _ = load(CASES[f'S052-RAW-SHAPE/{mode}/{mutation}'])
        differences = [i for i, (a, b) in enumerate(zip(good['wire'], bad['wire'])) if a != b]
        REPORT['negative_input_deltas'].append({'mode': mode, 'mutation': mutation, 'wire_changed_indices': differences,
                                               'same_marks': good['marks'] == bad['marks'], 'wire_count_equal': len(good['wire']) == len(bad['wire'])})
    bad, _, _ = load(CASES[f'S052-EVIDENCE/{mode}/unmatched_mark/normal'])
    REPORT['negative_input_deltas'].append({'mode': mode, 'mutation': 'unmatched_mark', 'first_wire_end': bad['marks'][0]['wireEnd'],
                                           'observation': '首排他窗口0..1仅含save，load与query均在窗口外；同一mark窗口规则族内重叠，非唯一诊断指纹'})

bad, _, _ = load(CASES['S052-EVIDENCE/symbolic-csv/wrong_amount/normal'])
captured, _, _ = load(CASES['S052-RAW-SHAPE/symbolic-csv/captured_compatibility'])
REPORT['symbolic_wrong_amount_earlier_only'] = {'changed_indices': [i for i, (a, b) in enumerate(zip(bad['wire'], captured['wire'])) if a != b],
                                             'last_query_unchanged': bad['wire'][12] == captured['wire'][12], 'marks_unchanged': bad['marks'] == captured['marks']}
REPORT['status'] = 'observed_input_consistency_only'
(B / 'validation/data-probe-r003.json').write_text(json.dumps(REPORT, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(REPORT, ensure_ascii=False))
