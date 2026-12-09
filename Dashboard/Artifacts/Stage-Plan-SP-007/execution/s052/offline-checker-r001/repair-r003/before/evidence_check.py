"""DataEase地图CSV与保存读回的离线业务检查，不执行产品或网络请求。"""
import argparse
import csv
import io
import json
import sys
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path
from urllib.parse import urlsplit


MARK_CONTRACTS = {
    'symbolic-csv': [('hard_reopened500', 'symbolic-map', True)],
    'map-stable': [('heat_stable_reopened', 'heat-map', True),
                   ('flow_stable_reopened', 'flow-map', True),
                   ('flow_corrected_stable_reopen', 'flow-map', True),
                   ('symbolic_restored_hard_reopen', 'symbolic-map', False)]
}


class InputError(Exception):
    pass


class EvidenceRejected(Exception):
    pass


def require(condition, reason):
    if not condition:
        raise EvidenceRejected(reason)


def read_bytes(path):
    try:
        return Path(path).read_bytes()
    except OSError as error:
        raise InputError('INPUT_MISSING: ' + Path(path).name) from error


def json_object(value, label):
    try:
        decoded = json.loads(value) if isinstance(value, (str, bytes)) else value
    except (ValueError, UnicodeError) as error:
        raise InputError('INPUT_JSON_INVALID: ' + label) from error
    if not isinstance(decoded, dict):
        raise InputError('INPUT_SHAPE_INVALID: ' + label)
    return decoded


def identity(value, label):
    if isinstance(value, bool) or not isinstance(value, (str, int)) or str(value) == '':
        raise InputError('INPUT_ID_MISSING: ' + label)
    return str(value)


def decimal(value):
    try:
        result = Decimal(str(value))
    except InvalidOperation as error:
        raise EvidenceRejected('NUMERIC_VALUE_INVALID') from error
    require(result.is_finite(), 'NUMERIC_VALUE_INVALID')
    return result


def same_json(left, right):
    """JSON数值允许1和1.0相等，但布尔值与数字属于不同类型。"""
    if isinstance(left, bool) or isinstance(right, bool):
        return type(left) is type(right) and left == right
    if isinstance(left, (int, float)) and isinstance(right, (int, float)):
        return left == right
    if type(left) is not type(right):
        return False
    if isinstance(left, dict):
        return left.keys() == right.keys() and all(same_json(left[key], right[key]) for key in left)
    if isinstance(left, list):
        return len(left) == len(right) and all(same_json(a, b) for a, b in zip(left, right))
    return left == right


def decode_wires(events, selection):
    result = []
    for index, raw in enumerate(events['wire']):
        if not isinstance(raw, dict):
            raise InputError('INPUT_SHAPE_INVALID: wire record')
        try:
            paths = {urlsplit(raw[key]).path for key in ['original', 'url'] if isinstance(raw.get(key), str)}
        except ValueError as error:
            raise InputError('INPUT_SHAPE_INVALID: wire URL') from error
        if len(paths) != 1:
            raise InputError('INPUT_SHAPE_INVALID: wire path missing or conflicting')
        route = paths.pop().rsplit('/', 1)[-1]
        path = urlsplit(raw.get('original', raw.get('url', ''))).path
        if path not in ['/api/chartData/getData', '/api/dataVisualization/updateCanvas', '/api/dataVisualization/findById']:
            continue
        request = json_object(raw.get('request'), 'wire.request')
        if 'body' not in raw:
            raise InputError('INPUT_RESPONSE_MISSING')
        body = json_object(raw['body'], 'wire.body')
        identity(request.get('id'), 'request.id')
        if route == 'getData':
            identity(request.get('sceneId'), 'query.sceneId')
            identity(request.get('tableId'), 'query.tableId')
        if type(raw.get('status')) is int and raw['status'] == 200 and type(body.get('code')) is int and body['code'] == 0:
            if route in ['getData', 'findById']:
                data = json_object(body.get('data'), 'response.data')
                identity(data.get('id'), 'response.id')
                if route == 'getData':
                    identity(data.get('sceneId'), 'response.sceneId')
                    identity(data.get('tableId'), 'response.tableId')
                    json_object(data.get('data'), 'query.data.data')
                else:
                    json_object(data.get('canvasViewInfo'), 'loaded.canvasViewInfo')
            else:
                json_object(request.get('canvasViewInfo'), 'saved.canvasViewInfo')
        result.append({'index': index, 'route': route, 'request': request, 'body': body, 'status': raw.get('status')})
    # 全部必需输入先解析完，不能让前面的HTTP/code错误遮住后面的坏JSON或缺响应。
    for wire in result:
        request, body, route = wire['request'], wire['body'], wire['route']
        require(type(wire['status']) is int and wire['status'] == 200, 'HTTP_FAILURE')
        require(type(body.get('code')) is int and body['code'] == 0, 'BUSINESS_FAILURE')
        if route == 'getData':
            data = json_object(body.get('data'), 'query.data')
            require(identity(request.get('sceneId'), 'query.sceneId') == selection['resource_id'], 'QUERY_RESOURCE_MISMATCH')
            require(identity(data.get('sceneId'), 'response.sceneId') == selection['resource_id'], 'QUERY_RESOURCE_MISMATCH')
            require(identity(data.get('id'), 'response.id') == identity(request.get('id'), 'query.id'), 'QUERY_CHART_MISMATCH')
            require(data.get('type') == request.get('type'), 'QUERY_TYPE_MISMATCH')
            require(identity(request.get('tableId'), 'query.tableId') == selection['dataset_id'], 'QUERY_DATASET_MISMATCH')
            require(identity(data.get('tableId'), 'response.tableId') == selection['dataset_id'], 'QUERY_DATASET_MISMATCH')
        else:
            require(identity(request.get('id'), route + '.id') == selection['resource_id'], 'LOAD_RESOURCE_MISMATCH' if route == 'findById' else 'SAVE_RESOURCE_MISMATCH')
            if route == 'findById':
                data = json_object(body.get('data'), 'load.data')
                require(identity(data.get('id'), 'load.data.id') == selection['resource_id'], 'LOAD_RESOURCE_MISMATCH')
    return result


def load_csv(path):
    try:
        reader = csv.DictReader(io.StringIO(read_bytes(path).decode('utf-8-sig')))
        required = {'id', 'shop', 'amount', 'longitude', 'latitude', 'end_longitude', 'end_latitude'}
        if reader.fieldnames is None or not required.issubset(reader.fieldnames):
            raise InputError('INPUT_CSV_FIELDS_MISSING')
        rows = list(reader)
    except (UnicodeError, csv.Error) as error:
        raise InputError('INPUT_CSV_INVALID') from error
    return rows


def field_mapping(data):
    mapping = {}
    for name in ['sourceFields', 'fields', 'detailFields']:
        values = data.get(name, [])
        require(isinstance(values, list), 'FIELD_MAPPING_INVALID')
        for field in values:
            require(isinstance(field, dict), 'FIELD_MAPPING_INVALID')
            original, encoded = field.get('originName'), field.get('dataeaseName')
            if not original or not encoded:
                continue
            require(isinstance(original, str) and isinstance(encoded, str), 'FIELD_MAPPING_INVALID')
            require(original not in mapping or mapping[original]['dataeaseName'] == encoded, 'FIELD_MAPPING_CONFLICT')
            mapping[original] = field
    return mapping


def eligible_rows(request, mapping, rows, selection):
    tree = request.get('customFilter')
    require(isinstance(tree, dict) and tree.get('logic') == 'and', 'FILTER_UNSUPPORTED')
    items = tree.get('items')
    require(isinstance(items, list) and len(items) == 2, 'FILTER_UNSUPPORTED')
    amount, branch = items
    require(isinstance(amount, dict) and amount.get('type') == 'item' and amount.get('subTree') is None
            and amount.get('term') == 'gt' and amount.get('filterType') == 'logic', 'FILTER_UNSUPPORTED')
    require(isinstance(branch, dict) and branch.get('type') == 'tree' and isinstance(branch.get('subTree'), dict), 'FILTER_UNSUPPORTED')
    subtree = branch['subTree']
    shops = subtree.get('items')
    require(subtree.get('logic') == 'or' and isinstance(shops, list) and len(shops) == 1 and isinstance(shops[0], dict), 'FILTER_UNSUPPORTED')
    shop = shops[0]
    require('amount' in mapping and 'shop' in mapping, 'FIELD_MAPPING_MISSING')
    require(identity(amount.get('fieldId'), 'amount.fieldId') == identity(mapping['amount'].get('id'), 'amount metadata.id'), 'FILTER_FIELD_MISMATCH')
    require(identity(shop.get('fieldId'), 'shop.fieldId') == identity(mapping['shop'].get('id'), 'shop metadata.id'), 'FILTER_FIELD_MISMATCH')
    allowed = shop.get('enumValue')
    require(shop.get('type') == 'item' and shop.get('subTree') is None
            and shop.get('filterType') == 'enum' and isinstance(allowed, list)
            and all(isinstance(value, str) for value in allowed), 'FILTER_UNSUPPORTED')
    require(set(allowed) == set(selection['allowed_shops']), 'FILTER_SHOPS_MISMATCH')
    threshold = decimal(amount.get('value'))
    return [row for row in rows if decimal(row['amount']) > threshold and row['shop'] in allowed], str(threshold)


def check_query(wire, rows, selection):
    request = wire['request']
    data = json_object(wire['body']['data'].get('data'), 'query.data.data')
    mapping = field_mapping(data)
    names = ['longitude', 'latitude'] + (['end_longitude', 'end_latitude'] if request['type'] == 'flow-map' else [])
    require(all(name in mapping for name in names + ['amount', 'shop', 'id']), 'FIELD_MAPPING_MISSING')
    eligible, threshold = eligible_rows(request, mapping, rows, selection)
    expected = defaultdict(Decimal)
    for row in eligible:
        expected[tuple(decimal(row[name]) for name in names)] += decimal(row['amount'])
    returned = data.get('tableRow')
    require(isinstance(returned, list), 'QUERY_ROWS_MISSING')
    actual = {}
    representatives = []
    for row in returned:
        require(isinstance(row, dict) and all(mapping[name]['dataeaseName'] in row for name in names + ['amount']), 'QUERY_ROW_FIELDS_MISSING')
        key = tuple(decimal(row[mapping[name]['dataeaseName']]) for name in names)
        require(key not in actual, 'DUPLICATE_QUERY_GROUP')
        actual[key] = decimal(row[mapping['amount']['dataeaseName']])
        if request['type'] == 'symbolic-map':
            details = row.get('details')
            require(isinstance(details, list) and len(details) == 1 and isinstance(details[0], dict), 'REPRESENTATIVE_MISMATCH')
            detail = details[0]
            # 真实detail只投影id/shop/聚合额；坐标由该ID的独立CSV行与分组核对。
            require(all(mapping[name]['dataeaseName'] in detail for name in ['id', 'shop', 'amount']), 'REPRESENTATIVE_MISMATCH')
            rid = identity(detail[mapping['id']['dataeaseName']], 'representative.id')
            candidates = [r for r in eligible if r['id'] == rid]
            require(len(candidates) == 1, 'REPRESENTATIVE_MISMATCH')
            source = candidates[0]
            require(tuple(decimal(source[name]) for name in names) == key, 'REPRESENTATIVE_MISMATCH')
            require(detail[mapping['shop']['dataeaseName']] == source['shop'], 'REPRESENTATIVE_MISMATCH')
            require(decimal(detail[mapping['amount']['dataeaseName']]) == expected[key], 'REPRESENTATIVE_MISMATCH')
            representatives.append({'id': rid, 'shop': source['shop']})
    require(actual == dict(expected), 'CSV_AGGREGATE_MISMATCH')
    return {'wire_index': wire['index'], 'type': request['type'], 'threshold': threshold,
            'groups': [{**{name: str(value) for name, value in zip(names, key)}, 'amount': str(amount)} for key, amount in sorted(expected.items())],
            'representatives': representatives}


def check_evidence(mode, events_path, csv_path, fixture_path):
    events = json_object(read_bytes(events_path), 'events')
    selection = json_object(read_bytes(fixture_path), 'fixture')
    if selection.get('schema_version') != 's052_evidence_selection_v1':
        raise InputError('INPUT_SHAPE_INVALID: fixture version')
    for key in ['wire', 'marks']:
        if not isinstance(events.get(key), list):
            raise InputError('INPUT_SHAPE_INVALID: ' + key)
    for key in ['component_ids', 'allowed_shops', 'marks']:
        if not isinstance(selection.get(key), list) or not selection[key]:
            raise InputError('INPUT_SHAPE_INVALID: fixture.' + key)
    for key in ['resource_id', 'dataset_id']:
        selection[key] = identity(selection.get(key), 'fixture.' + key)
    if any(not isinstance(spec, dict) for spec in selection['marks']) or any(not isinstance(shop, str) for shop in selection['allowed_shops']):
        raise InputError('INPUT_SHAPE_INVALID: mark or shop selection')
    declared = [(spec.get('name'), spec.get('type'), spec.get('check_aggregate'))
                for spec in selection['marks'] if isinstance(spec, dict)]
    if declared != MARK_CONTRACTS.get(mode) or any(type(spec.get('check_aggregate')) is not bool for spec in selection['marks'] if isinstance(spec, dict)):
        raise InputError('INPUT_SHAPE_INVALID: mode mark contract')
    component_ids = [identity(cid, 'fixture.component_ids') for cid in selection['component_ids']]
    if len(set(component_ids)) != len(component_ids) or len(component_ids) < 2:
        raise InputError('INPUT_SHAPE_INVALID: two distinct component identities required')
    selection['component_ids'] = component_ids
    for spec in selection['marks']:
        if identity(spec.get('chart_id'), 'fixture.chart_id') not in component_ids:
            raise InputError('INPUT_SHAPE_INVALID: selected chart outside component identities')
    rows = load_csv(csv_path)
    require(bool(events['wire']), 'OBSERVATION_EMPTY')
    for key in ['pageErrors', 'errors']:
        require(not events.get(key), 'CAPTURE_ERRORS_PRESENT')
    wires = decode_wires(events, selection)
    require(len({row['id'] for row in rows}) == len(rows), 'CSV_DUPLICATE_ID')
    selected_marks = []
    for spec in selection['marks']:
        if not isinstance(spec, dict) or not isinstance(spec.get('name'), str):
            raise InputError('INPUT_SHAPE_INVALID: mark selection')
        matches = [m for m in events['marks'] if isinstance(m, dict) and m.get('name') == spec['name']]
        require(len(matches) == 1, 'REQUIRED_MARK_MISSING_OR_DUPLICATE')
        mark = matches[0]
        end = mark.get('wireEnd')
        require(type(end) is int and 0 <= end <= len(events['wire']), 'WIRE_END_INVALID')
        selected_marks.append((spec, mark))
    previous = 0
    pairs, aggregate_wires = [], {}
    for spec, mark in selected_marks:
        end = mark['wireEnd']
        require(end > previous, 'WIRE_END_INVALID')
        window = [w for w in wires if previous <= w['index'] < end]
        saves = [w for w in window if w['route'] == 'updateCanvas']
        require(bool(saves), 'SAVE_LOAD_PAIR_MISSING')
        require(len(saves) == 1, 'SAVE_SEQUENCE_AMBIGUOUS')
        save = saves[0]
        loads = [w for w in window if w['route'] == 'findById' and w['index'] > save['index']]
        if not loads:
            require(not any(w['route'] == 'findById' for w in window), 'SAVE_LOAD_ORDER_INVALID')
            raise EvidenceRejected('SAVE_LOAD_PAIR_MISSING')
        load = loads[0]
        saved = json_object(save['request'].get('canvasViewInfo'), 'saved.canvasViewInfo')
        loaded = json_object(load['body']['data'].get('canvasViewInfo'), 'loaded.canvasViewInfo')
        for cid in selection['component_ids']:
            require(cid in saved and cid in loaded and isinstance(saved[cid], dict) and isinstance(loaded[cid], dict), 'PERSISTED_COMPONENT_MISSING')
            require('customFilter' in saved[cid] and 'customFilter' in loaded[cid], 'PERSISTED_TREE_MISSING')
            require(same_json(saved[cid]['customFilter'], loaded[cid]['customFilter']), 'PERSISTED_TREE_MISMATCH')
        matches = [w for w in window if w['route'] == 'getData' and w['index'] > load['index']
                   and identity(w['request'].get('id'), 'query.id') == identity(spec.get('chart_id'), 'fixture.chart_id')
                   and w['request'].get('type') == spec.get('type')]
        require(bool(matches), 'MARK_QUERY_MISSING')
        matched = matches[-1]
        diagnostic = mark.get('diagnostic')
        require(isinstance(diagnostic, dict) and isinstance(diagnostic.get('source'), dict), 'MARK_DIAGNOSTIC_MISSING')
        require('tree' in diagnostic['source'] and same_json(diagnostic['source']['tree'], matched['request'].get('customFilter')), 'MARK_QUERY_TREE_MISMATCH')
        require('clipboard' in diagnostic and diagnostic['clipboard'] is None, 'REOPEN_CLIPBOARD_NOT_EMPTY')
        pairs.append({'mark': spec['name'], 'save_wire': save['index'], 'load_wire': load['index']})
        if spec.get('check_aggregate'):
            aggregate_wires[matched['index']] = matched
        previous = end
    if mode == 'symbolic-csv':
        chart_ids = {identity(spec.get('chart_id'), 'fixture.chart_id') for spec in selection['marks']}
        aggregate_wires = {w['index']: w for w in wires if w['route'] == 'getData' and w['request'].get('type') == 'symbolic-map'
                           and identity(w['request'].get('id'), 'query.id') in chart_ids}
    require(bool(aggregate_wires), 'MATCHING_QUERY_MISSING')
    checks = [check_query(wire, rows, selection) for _, wire in sorted(aggregate_wires.items())]
    notes = events.get('driverFailures', [])
    return {'classification': 'pass', 'matching_query_count': len(checks), 'save_load_pair_count': len(pairs),
            'query_checks': checks, 'save_load_pairs': pairs,
            'capture_notes_count': len(notes) if isinstance(notes, list) else None,
            'claim': '离线载荷与CSV检查；不证明产品/UI/真实权限或当前运行身份'}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mode', choices=['symbolic-csv', 'map-stable'], required=True)
    parser.add_argument('--events', type=Path, required=True)
    parser.add_argument('--csv', type=Path, required=True)
    parser.add_argument('--fixture', type=Path, required=True)
    args = parser.parse_args(argv)
    try:
        result = check_evidence(args.mode, args.events, args.csv, args.fixture)
    except InputError as error:
        print(json.dumps({'classification': 'input_error', 'reason': str(error)}, ensure_ascii=False), file=sys.stderr)
        return 2
    except EvidenceRejected as error:
        print(json.dumps({'classification': 'evidence_rejected', 'reason': str(error)}, ensure_ascii=False), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
