"""冻结S052业务输入；本脚本不实现或运行待修复的证据checker。"""
from pathlib import Path
import collections
import copy
import hashlib
import json
import zipfile

OUT = Path(__file__).resolve().parent
S052 = OUT.parent.parent
ROOT = S052.parents[4]
OLD = json.loads((S052 / 'cases-r003.json').read_text())
AUDIT = json.loads((S052 / 'pre-review-output-r002/wire-shape-delta-r002.json').read_text())
CSV = next((ROOT / 'Dashboard/Artifacts').glob('DT_DM-478391*/S02-F01/MVP-20261027/runtime-fixtures/TeaMaterialExtended-r001.csv'))
MAIN = '7520741153101058048'
TARGET = '7520752064427724800'
RESOURCE = '1312476889213964288'
DATASET = '1312472054565572608'


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode('utf-8')


def digest(value):
    return hashlib.sha256(value).hexdigest()


def obj(value):
    return json.loads(value) if isinstance(value, str) else value


def edit_body(event, fn):
    value = obj(event['body'])
    fn(value)
    event['body'] = json.dumps(value, ensure_ascii=False)


def query(event):
    return '/chartData/getData' in event.get('original', event.get('url', ''))


def insert_event(events, index, event):
    events['wire'].insert(index, event)
    for mark in events['marks']:
        if mark.get('wireEnd', -1) >= index:
            mark['wireEnd'] += 1


def remove_events(events, indices):
    selected = set(indices)
    events['wire'] = [item for i, item in enumerate(events['wire']) if i not in selected]
    for mark in events['marks']:
        if isinstance(mark.get('wireEnd'), int):
            mark['wireEnd'] -= sum(i < mark['wireEnd'] for i in selected)


def base(mode, captured=False):
    source = AUDIT['observations'][0 if mode == 'symbolic-csv' else 1]['legacy_ref']
    raw = (ROOT / source['path']).read_bytes()
    if digest(raw) != source['sha256']:
        raise ValueError('来源摘要漂移')
    original = json.loads(raw)
    if mode == 'symbolic-csv':
        batches = [('hard_reopened500', [7, 8, 12], 'symbolic-map')]
    else:
        batches = [('heat_stable_reopened', [7, 8, 10], 'heat-map'),
                   ('flow_stable_reopened', [14, 15, 17], 'flow-map'),
                   ('flow_corrected_stable_reopen', [23, 24, 27], 'flow-map'),
                   ('symbolic_restored_hard_reopen', [31, 32, 36], 'symbolic-map')]
    selection = {'schema_version': 's052_evidence_selection_v1', 'resource_id': RESOURCE,
                 'dataset_id': DATASET, 'component_ids': [MAIN, TARGET],
                 'allowed_shops': ['果元店', '南都店', '香橙店', '乐园店', '红叶店', '水围店'],
                 'marks': [{'name': name, 'chart_id': MAIN, 'type': typ,
                            'check_aggregate': mode == 'symbolic-csv' or i < 3,
                            'hard_reopen': 'hard_reopen' in name}
                           for i, (name, _, typ) in enumerate(batches)],
                 'evidence_layer': 'historical_capture_payload_only' if captured else 'synthetic_shape_excerpt',
                 'capture_source': source,
                 'identity_limit': 'chart_id是独立fixture的预期选择，不是原mark的网络字段；仅验证声明选择对应的载荷，不能证明UI选中归属/真实reload动作/权限。'}
    if captured:
        return raw, selection
    events = {'wire': [], 'marks': [], 'pageErrors': [], 'errors': []}
    for name, indices, _ in batches:
        events['wire'].extend(copy.deepcopy(original['wire'][i]) for i in indices)
        mark = copy.deepcopy(next(m for m in original['marks'] if m['name'] == name))
        mark['wireEnd'] = len(events['wire'])
        events['marks'].append(mark)
    selection['selected_source_wire_indices'] = [indices for _, indices, _ in batches]
    return encoded(events), selection


def make_case(mode, mutation):
    # 原wrong_amount身份也保护“前面错误、最后正确”：不能只查最后一次查询。
    earlier_symbolic_amount = mode == 'symbolic-csv' and mutation == 'wrong_amount'
    raw, selection = base(mode, captured=earlier_symbolic_amount)
    if earlier_symbolic_amount:
        selection['evidence_layer'] = 'synthetic_mutation_of_capture'
    events = json.loads(raw)
    csv_bytes = CSV.read_bytes()
    first_query = next(i for i, w in enumerate(events['wire']) if query(w)
                       and obj(w['request'])['id'] == MAIN
                       and (mode != 'symbolic-csv' or obj(w['request'])['type'] == 'symbolic-map'))
    q = events['wire'][first_query]
    first_load = 1
    fingerprint = None
    if mutation == 'missing_file':
        return None, csv_bytes, selection, 'INPUT_MISSING'
    if mutation == 'bad_json':
        return b'{not-json\n', csv_bytes, selection, 'INPUT_JSON_INVALID'
    if mutation == 'schema_insufficient':
        return encoded({'wire': {}, 'marks': []}), csv_bytes, selection, 'INPUT_SHAPE_INVALID'
    if mutation == 'legitimate_zero_query_rows':
        csv_bytes = csv_bytes.splitlines(keepends=True)[0]
        for w in events['wire']:
            if query(w):
                edit_body(w, lambda value: value['data']['data'].__setitem__('tableRow', []))
    elif mutation == 'missing_field':
        def missing(value):
            data = value['data']['data']
            for key in ['sourceFields', 'detailFields', 'fields']:
                data[key] = [f for f in data.get(key, []) if f.get('originName') != 'amount']
        edit_body(q, missing)
        fingerprint = 'FIELD_MAPPING_MISSING'
    elif mutation == 'http_failure':
        q['status'] = 500
        fingerprint = 'HTTP_FAILURE'
    elif mutation == 'business_failure':
        edit_body(q, lambda value: value.__setitem__('code', 1))
        fingerprint = 'BUSINESS_FAILURE'
    elif mutation == 'wrong_amount':
        def amount(value):
            data = value['data']['data']
            fields = data.get('sourceFields', []) + data.get('fields', []) + data.get('detailFields', [])
            key = next(f['dataeaseName'] for f in fields if f['originName'] == 'amount')
            data['tableRow'][0][key] = '0'
        edit_body(q, amount)
        fingerprint = 'CSV_AGGREGATE_MISMATCH'
    elif mutation == 'wrong_representative':
        def representative(value):
            data = value['data']['data']
            fields = data.get('sourceFields', []) + data.get('fields', []) + data.get('detailFields', [])
            key = next(f['dataeaseName'] for f in fields if f['originName'] == 'id')
            data['tableRow'][0]['details'][0][key] = 'S052-NONEXISTENT-ROW'
        edit_body(q, representative)
        fingerprint = 'REPRESENTATIVE_MISMATCH'
    elif mutation == 'wrong_filter_tree':
        events['marks'][0]['diagnostic']['source']['tree']['items'][0]['value'] = '999'
        fingerprint = 'MARK_QUERY_TREE_MISMATCH'
    elif mutation == 'wrong_saved_tree':
        def saved(value):
            views = obj(value['data']['canvasViewInfo'])
            views[MAIN]['customFilter']['items'][0]['value'] = '999'
            value['data']['canvasViewInfo'] = views
        edit_body(events['wire'][first_load], saved)
        fingerprint = 'PERSISTED_TREE_MISMATCH'
    elif mutation == 'missing_save_load_pair':
        remove_events(events, [i for i, w in enumerate(events['wire']) if '/updateCanvas' in w.get('original', w.get('url', ''))])
        fingerprint = 'SAVE_LOAD_PAIR_MISSING'
    elif mutation == 'missing_hard_reload':
        events['marks'] = [m for m in events['marks'] if 'hard_reopen' not in m['name']]
        fingerprint = 'REQUIRED_MARK_MISSING'
    elif mutation == 'empty_observation':
        events['wire'] = []
        events['marks'] = []
        fingerprint = 'OBSERVATION_EMPTY'
    elif mutation == 'unmatched_mark':
        events['marks'][0]['wireEnd'] = 1
        fingerprint = 'MARK_QUERY_MISSING'
    elif mutation == 'duplicate_query_key':
        def duplicate(value):
            rows = value['data']['data']['tableRow']
            rows.append(copy.deepcopy(rows[0]))
        edit_body(q, duplicate)
        fingerprint = 'DUPLICATE_QUERY_GROUP'
    elif mutation == 'duplicate_save_pair':
        insert_event(events, 1, copy.deepcopy(events['wire'][0]))
        fingerprint = 'SAVE_SEQUENCE_AMBIGUOUS'
    elif mutation == 'wrong_resource':
        req = obj(q['request'])
        req['sceneId'] = 'S052-WRONG-RESOURCE'
        q['request'] = json.dumps(req, ensure_ascii=False)
        fingerprint = 'QUERY_RESOURCE_MISMATCH'
    elif mutation == 'invalid_wireEnd':
        events['marks'][0]['wireEnd'] = -1
        fingerprint = 'WIRE_END_INVALID'
    elif mutation == 'wrong_order':
        events['wire'][0], events['wire'][1] = events['wire'][1], events['wire'][0]
        fingerprint = 'SAVE_LOAD_ORDER_INVALID'
    elif mutation == 'missing_response':
        del q['body']
        fingerprint = 'INPUT_RESPONSE_MISSING'
    elif mutation == 'wrong_load_resource':
        req = obj(events['wire'][first_load]['request'])
        req['id'] = 'S052-WRONG-RESOURCE'
        events['wire'][first_load]['request'] = json.dumps(req, ensure_ascii=False)
        fingerprint = 'LOAD_RESOURCE_MISMATCH'
    elif mutation != 'valid':
        raise ValueError('未声明的业务fixture: ' + mutation)
    return encoded(events), csv_bytes, selection, fingerprint


entries = {}
cases = []


def add_inputs(prefix, events, csv_bytes, selection):
    refs = {}
    for name, data in [('events.json', events), ('fixture.csv', csv_bytes), ('fixture.json', encoded(selection))]:
        if data is None:
            refs[name] = {'absent': True}
        else:
            key = prefix + '/' + name
            if key in entries and entries[key] != data:
                raise ValueError('输入内容冲突')
            entries[key] = data
            refs[name] = {'entry': key, 'sha256': digest(data), 'bytes': len(data)}
    return refs


for old in OLD['planned_tests']:
    if not old['case_id'].startswith('S052-EVIDENCE/'):
        continue
    _, mode, mutation, python_mode = old['case_id'].split('/')
    data, csv_bytes, selection, fingerprint = make_case(mode, mutation)
    refs = add_inputs(mode + '/' + mutation, data, csv_bytes, selection)
    cases.append({'case_id': old['case_id'], 'python_mode': python_mode, 'inputs': refs,
                  'expected_exit': old['oracle']['exit'], 'expected_classification': old['oracle']['classification'],
                  'expected_rejection_family': fingerprint, 'evidence_layer': selection['evidence_layer'],
                  'original_behavior_obligation_preserved': True,
                  'old_observed_payload_superseded': '旧1300/1pair等为另一合成数据实例，不作本数据实例预期；CSV分组/代表/完整树/配对/marks规则不减。'})

for mode in ['symbolic-csv', 'map-stable']:
    raw, selection = base(mode, captured=True)
    refs = add_inputs(mode + '/captured_compatibility', raw, CSV.read_bytes(), selection)
    cases.append({'case_id': 'S052-RAW-SHAPE/' + mode + '/captured_compatibility', 'inputs': refs,
                  'python_modes': ['normal', 'O'], 'expected_exit': 0, 'expected_classification': 'pass',
                  'evidence_layer': 'historical_capture_payload_only',
                  'claim_limit': '原字节兼容性正控，非本轮产品运行或真实UI选择/硬刷新证明'})
    for mutation in ['wrong_order', 'missing_response', 'wrong_load_resource']:
        data, csv_bytes, selection, fingerprint = make_case(mode, mutation)
        refs = add_inputs(mode + '/' + mutation, data, csv_bytes, selection)
        cases.append({'case_id': 'S052-RAW-SHAPE/' + mode + '/' + mutation, 'inputs': refs,
                      'python_modes': ['normal', 'O'], 'expected_exit': 2 if mutation == 'missing_response' else 1,
                      'expected_classification': 'input_error' if mutation == 'missing_response' else 'evidence_rejected',
                      'expected_rejection_family': fingerprint, 'evidence_layer': 'synthetic_shape_excerpt'})

archive = OUT / 'wire-fixtures.zip'
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name, data in sorted(entries.items()):
        info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100600 << 16
        z.writestr(info, data)
manifest = {'schema_version': 's052_wire_inputs_v4', 'archive': {'path': str(archive.relative_to(ROOT)), 'sha256': digest(archive.read_bytes())},
            'original_78_case_ids_preserved': len([c for c in cases if c['case_id'].startswith('S052-EVIDENCE/')]),
            'additional_raw_shape_cases': 8, 'cases': cases,
            'source_csv': {'path': str(CSV.relative_to(ROOT)), 'sha256': digest(CSV.read_bytes())},
            'not_run': True, 'purpose': '冻结输入及预期，不实现checker或预签GREEN；只用标准zipfile解压到独立临时目录，无通用变异平台。'}
(OUT / 'fixture-manifest.json').write_bytes(encoded(manifest))
print(json.dumps({'cases': len(cases), 'archive_entries': len(entries), 'zip_bytes': archive.stat().st_size, 'product_checks_run': False}))
