"""独立按冻结模板协议重建r004/r005，核对实际变化全集。"""
from pathlib import Path
import copy
import hashlib
import json
from collections import Counter

OUT = Path(__file__).resolve().parent
STATE = json.loads((OUT/'source-audit-r001.json').read_text())
BASE = Path(STATE['tree'])/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                     separators=(',', ':')).encode()).hexdigest()


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def merge(before, patch):
    result = copy.deepcopy(before)
    for key, value in patch.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = merge(result[key], value)
        else:
            result[key] = copy.deepcopy(value)
    return result


def materialize(name):
    data = json.loads((BASE/name).read_text())
    parent_path = BASE/data['parent_ref']['path']
    require(hashlib.sha256(parent_path.read_bytes()).hexdigest() == data['parent_ref']['sha256'], '父包摘要不匹配')
    parent = json.loads(parent_path.read_text())
    result = {key: copy.deepcopy(parent[key]) for key in data['inherit_fields']}
    result.update(copy.deepcopy(data))
    templates = {row['id']: row['value'] for row in data['fixture_templates']}
    fixtures = {}
    for definition in data['fixture_definitions']:
        value = {}
        for name in definition['template_ids']:
            value = merge(value, templates[name])
        value = merge(value, definition['overrides'])
        require(canonical(value) == definition['sha256'], 'fixture摘要不匹配')
        require(definition['id'] not in fixtures, 'fixture身份重复')
        fixtures[definition['id']] = value
    steps = {row['id']: row['value'] for row in data['step_sequences']}
    expectations = {row['id']: row['value'] for row in data['expectations']}
    traces = []
    for compact in data['traces']:
        trace = merge(data['trace_defaults'], compact)
        trace['steps'] = copy.deepcopy(steps[trace.pop('steps_ref')])
        trace['expected'] = copy.deepcopy(expectations[trace.pop('expected_ref')])
        require(canonical(fixtures[trace['fixture_id']]) == trace['fixture_sha256'], 'trace与fixture摘要不匹配')
        traces.append(trace)
    result['traces'] = traces
    result['materialized_fixtures'] = fixtures
    require(canonical(traces) == data['materialized_registry_sha256'], 'registry摘要不匹配')
    require(canonical(fixtures) == data['materialized_fixtures_sha256'], 'fixture registry摘要不匹配')
    return result


def main():
    old, new = materialize('cases-r004.json'), materialize('cases-r005.json')
    for key in ['cases', 'traces', 'resource_slots']:
        require([row['id'] for row in old[key]] == [row['id'] for row in new[key]], key+'身份顺序变化')
    require(len(new['cases']) == 89 and len(new['traces']) == 733 and len(new['resource_slots']) == 147, '原分母变化')
    changes = []
    for prior, current in zip(old['traces'], new['traces']):
        require(prior['argv'] == current['argv'] and prior.get('child_argv') == current.get('child_argv'), 'argv变化')
        if prior != current:
            changes.append({'id': current['id'], 'fixture_before': prior['fixture_id'],
                            'fixture_after': current['fixture_id'], 'expected_changed': prior['expected'] != current['expected']})
    require(len(changes) == 6, '六条实际差异不匹配')
    require(all(new['materialized_fixtures'][key] == value for key, value in old['materialized_fixtures'].items()), '旧50fixture变化')
    require(len(new['materialized_fixtures']) == 51, '新fixture分母不匹配')
    changed_slots = [left['id'] for left, right in zip(old['resource_slots'], new['resource_slots']) if left != right]
    require(len(changed_slots) == 3, '三个slot表实际差异不匹配')
    conditional = [trace for trace in new['traces'] if trace['parameters'].get('resource_applicability') == 'conditional_absence']
    by_id = {trace['id']: trace for trace in new['traces']}
    for trace in conditional:
        counterparts = trace['parameters']['positive_counterpart_trace_ids']
        require(len(counterparts) == 1, '缺席的正向对应数不匹配')
        counterpart = by_id[counterparts[0]]
        require(counterpart['parameters']['order'] == trace['parameters']['order'], '正向对应卸载顺序不匹配')
        require(counterpart['parameters']['slot_id'] == trace['parameters']['slot_id'].replace('g2-owned/', 'g2-legacy/'), '正向对应slot不匹配')
        require(counterpart['parameters']['fault']['timing'] == 'before-effect', '正向对应故障政策变化')
        require(new['materialized_fixtures'][counterpart['fixture_id']]['chart']['type'] == 'bar', '正向对应缺bar输入')
    summary = {'cases': 89, 'traces': 733, 'resource_slots': 147, 'fixtures': 51,
               'changed_traces': changes, 'unchanged_traces': 727, 'changed_slots': changed_slots,
               'old_50_fixtures_preserved': True,
               'new_fixture_ids': list(set(new['materialized_fixtures'])-set(old['materialized_fixtures'])),
               'registry_sha256': canonical(new['traces']), 'fixtures_sha256': canonical(new['materialized_fixtures']),
               'matrix_classes': dict(Counter(row['evidence_class'] for row in new['resource_slot_creation_matrix'])),
               'r005_equals_delivered_materializer': new == json.loads((OUT/'materialized-r005.json').read_text()),
               'conditional_counterpart_order_slot_fault_checked': len(conditional)}
    for name, value in [('independent-materialized-r004.json', old), ('independent-materialized-r005.json', new),
                        ('independent-materialization-check-r001.json', summary)]:
        (OUT/name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    main()
