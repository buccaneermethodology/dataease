import argparse
import copy
import hashlib
import json
from pathlib import Path


def canonical_sha(value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(raw).hexdigest()


def merge(base, patch):
    result = copy.deepcopy(base)
    for key, value in patch.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = merge(result[key], value)
        else:
            result[key] = copy.deepcopy(value)
    return result


def read_package(path):
    data = json.loads(path.read_text())
    parent_path = path.parent / data['parent_ref']['path']
    assert hashlib.sha256(parent_path.read_bytes()).hexdigest() == data['parent_ref']['sha256'], 'PARENT_DRIFT'
    parent = json.loads(parent_path.read_text())
    return data, parent


def materialize(data, parent):
    result = {key: copy.deepcopy(parent[key]) for key in data['inherit_fields']}
    result.update(copy.deepcopy(data))
    templates = {row['id']: row['value'] for row in data['fixture_templates']}
    fixtures = {}
    for definition in data['fixture_definitions']:
        value = {}
        for template_id in definition['template_ids']:
            value = merge(value, templates[template_id])
        value = merge(value, definition['overrides'])
        assert canonical_sha(value) == definition['sha256'], 'FIXTURE_HASH:' + definition['id']
        fixtures[definition['id']] = value
    steps = {row['id']: row['value'] for row in data['step_sequences']}
    expected = {row['id']: row['value'] for row in data['expectations']}
    traces = []
    for compact in data['traces']:
        row = merge(data['trace_defaults'], compact)
        row['steps'] = copy.deepcopy(steps[row.pop('steps_ref')])
        row['expected'] = copy.deepcopy(expected[row.pop('expected_ref')])
        assert row['fixture_sha256'] == canonical_sha(fixtures[row['fixture_id']]), 'TRACE_FIXTURE_HASH:' + row['id']
        traces.append(row)
    result['traces'] = traces
    result['materialized_fixtures'] = fixtures
    return result


def semantic_conflicts(result):
    cases = {row['id']: row for row in result['cases']}
    fixtures = result['materialized_fixtures']
    conflicts = []

    def require(trace, condition, kind):
        if not condition:
            conflicts.append({'trace_id': trace['id'], 'kind': kind, 'fixture_id': trace['fixture_id']})

    for trace in result['traces']:
        case = cases[trace['case_id']]
        f = fixtures[trace['fixture_id']]
        p = trace.get('parameters', {})
        cid = case['id']
        require(trace, f['saveActive'] == f['initial_owner']['saveActive'], 'ROOT_OWNER_SAVEACTIVE')
        require(trace, f['selector'] in result['selector_catalog'], 'SELECTOR_DEFINED')
        catalog = result['selector_catalog'][f['selector']]
        require(trace, f['library'] == catalog['library'], 'SELECTOR_LIBRARY')
        if p.get('fixture_selector'):
            require(trace, p['fixture_selector'] == f['selector'], 'PARAMETER_SELECTOR')
        if p.get('library'):
            require(trace, p['library'] == f['library'], 'PARAMETER_LIBRARY')
        if p.get('initial_owner'):
            require(trace, all(f['initial_owner'].get(k) == v for k, v in p['initial_owner'].items()), 'PARAMETER_OWNER')
        if cid.startswith('S049-ADOPT-W'):
            declared = case['when']['libraries'][0]
            require(trace, f['selector'] == declared, 'ADOPT_DECLARED_SELECTOR')
            wid = cid.removeprefix('S049-ADOPT-')
            if wid in ['W08', 'W09', 'W10']:
                require(trace, f['library'] == 'rich-text' and f['metadata']['kind'] == 'rich-text', 'RICH_WRITE_REACHABLE')
            if wid == 'W11':
                require(trace, f['library'] == 'picture-group' and f['query']['kind'] == 'queried'
                        and f['metadata']['queried'] is True, 'PICTURE_WRITE_REACHABLE')
            if wid == 'W12':
                require(trace, f['library'] == 'g2' and f['metadata']['publishOrigin'] is True
                        and f['response_flags']['drill'] is False
                        and f['request_context']['linkageFilters'] == [], 'ORIGIN_WRITE_REACHABLE')
            if wid == 'W13':
                require(trace, f['library'] == 's2' and f['metadata']['publishPure'] is True, 'PURE_WRITE_REACHABLE')
            if wid in ['W18', 'W19', 'W20']:
                require(trace, f['dataPrepareState'] is True and f['initial_owner']['saveActive'] is True,
                        'SNAPSHOT_WRITE_REACHABLE')
        if cid.startswith('S049-POSITIVE-'):
            require(trace, f['selector'] == case['given']['library'], 'POSITIVE_SELECTOR')
            require(trace, trace['expected']['query_calls'] == f['query']['logical_calls'], 'POSITIVE_QUERY_COUNT')
            require(trace, trace['expected']['metadata_kind'] == f['metadata']['kind'], 'POSITIVE_METADATA')
        if cid == 'S049-OWNER-DIRTY':
            require(trace, f['initial_owner']['dirty'] is True, 'DIRTY_INITIAL')
        if cid == 'S049-OWNER-CLEAN':
            require(trace, f['initial_owner']['dirty'] is False, 'CLEAN_INITIAL')
        if cid == 'S049-OWNER-UNMANAGED':
            require(trace, f['saveActive'] is False and f['initial_owner']['saveActive'] is False, 'UNMANAGED_INITIAL')
            if trace['variant_id'] == 'mark-noop':
                require(trace, trace['expected']['owner_write_counts'] == {'editGeneration': 0, 'dirty': 0}
                        and not p.get('injected_write_fault'), 'UNMANAGED_MARK_NOOP')
        if cid == 'S049-OWNER-PREPARE-OFF':
            require(trace, f['dataPrepareState'] is False, 'PREPARE_OFF_INITIAL')
            require(trace, trace['expected']['write_counts'] == {'W18': 0, 'W19': 0, 'W20': 0}
                    and p.get('injected_write_fault') is False, 'PREPARE_OFF_NO_PHANTOM_FAULT')
        if not f['dataPrepareState']:
            point = p.get('fault_point')
            require(trace, point not in ['W18', 'W19', 'W20'], 'DISABLED_SNAPSHOT_FAULT_UNREACHABLE')
        require(trace, 'equals_event_after_owner_dirty' not in json.dumps(trace['expected']), 'STALE_EVENT_AFTER_DIRTY_ORACLE')
        if p.get('compensation_scenario'):
            scenario = p['compensation_scenario']
            e = trace['expected']
            if scenario['owner'] == 'replaced':
                require(trace, e['compensation_edit_count'] == 0 and e['new_owner_unchanged'] is True, 'REPLACED_OWNER_NO_MARK')
            elif not scenario['document_changed']:
                require(trace, e['compensation_edit_count'] == 0, 'NO_DOCUMENT_CHANGE_NO_MARK')
            else:
                require(trace, e['compensation_edit_count'] == 1 and e['generation_delta_at_compensation'] == 1
                        and e['dirty_after_compensation'] is True and e['save_facts_preserved'] is True,
                        'COMPENSATION_EDIT_REQUIRED')
    return conflicts


def validate(data, parent, result):
    assert [c['id'] for c in data['cases']] == [c['id'] for c in parent['cases']], 'CASE_IDENTITY'
    assert len({t['id'] for t in result['traces']}) == len(result['traces']) == data['trace_count'], 'TRACE_IDENTITY'
    assert sum(len(c['variants']) for c in data['cases']) == data['trace_count'], 'CASE_TRACE_COUNT'
    assert canonical_sha(result['traces']) == data['materialized_registry_sha256'], 'REGISTRY_HASH'
    assert canonical_sha(result['materialized_fixtures']) == data['materialized_fixtures_sha256'], 'FIXTURE_REGISTRY_HASH'
    for row in data['step_sequences'] + data['expectations']:
        assert canonical_sha(row['value']) == row['sha256'], 'SHARED_TABLE_HASH'
    for trace in result['traces']:
        assert trace['expected'] is not None and trace['argv'] and trace['steps'] and trace['observe_at']
        assert trace['execution_verdict'] == 'not_run'
    conflicts = semantic_conflicts(result)
    assert not conflicts, json.dumps(conflicts, ensure_ascii=False)
    mapped = {m['old_trace_id'] for m in data['r002_trace_evolution']}
    assert mapped == {t['id'] for t in parent['traces']}, 'OLD_TRACE_MAPPING'
    for m in data['r002_trace_evolution']:
        assert m['current_trace_id'] in {t['id'] for t in result['traces']}, 'UNRESOLVED_EVOLUTION'
    assert len(set(data['review_conflicts']['old_trace_ids'])) == 48, 'REVIEW_CONFLICT_DENOMINATOR'
    assert set(data['review_conflicts']['old_trace_ids']).issubset(mapped), 'REVIEW_CONFLICT_NOT_MAPPED'
    return {'cases': len(data['cases']), 'traces': len(result['traces']),
            'fixtures': len(result['materialized_fixtures']), 'semantic_conflicts': 0,
            'formal_traces_executed': 0}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--trace')
    args = parser.parse_args()
    package_path = Path(__file__).resolve().parent.parent / 'cases-r003.json'
    data, parent = read_package(package_path)
    result = materialize(data, parent)
    summary = validate(data, parent, result)
    if args.trace:
        trace = next(t for t in result['traces'] if t['id'] == args.trace)
        print(json.dumps({'trace': trace, 'fixture': result['materialized_fixtures'][trace['fixture_id']]}, ensure_ascii=False, indent=2))
    else:
        print(json.dumps(summary, ensure_ascii=False))
