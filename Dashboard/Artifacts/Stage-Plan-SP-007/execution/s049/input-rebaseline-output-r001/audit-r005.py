import copy
import hashlib
import importlib.util
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

OUTPUT = Path(__file__).resolve().parent
BASE = OUTPUT.parent
ROOT = BASE.parents[4]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    return json.loads(path.read_text())


def write_json(name, value):
    (OUTPUT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def source_ref(path):
    return {'path': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def pointers(before, after, pointer=''):
    if type(before) is not type(after):
        return [{'pointer': pointer, 'before': before, 'after': after}]
    if isinstance(before, dict):
        result = []
        for key in sorted(set(before) | set(after)):
            escaped = key.replace('~', '~0').replace('/', '~1')
            child = pointer + '/' + escaped
            if key not in before:
                result.append({'pointer': child, 'before_state': 'absent', 'after': after[key]})
            elif key not in after:
                result.append({'pointer': child, 'before': before[key], 'after_state': 'absent'})
            else:
                result.extend(pointers(before[key], after[key], child))
        return result
    if isinstance(before, list) and len(before) == len(after):
        return [row for index, (left, right) in enumerate(zip(before, after))
                for row in pointers(left, right, pointer + '/' + str(index))]
    return [] if before == after else [{'pointer': pointer, 'before': before, 'after': after}]


require(not sys.flags.optimize, 'OPTIMIZED_PYTHON_FORBIDDEN')
spec = importlib.util.spec_from_file_location('materializer', OUTPUT / 'materialize-r005.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
data, parent = module.read_package(BASE / 'cases-r005.json')
result = module.materialize(data, parent)
summary = module.validate(data, parent, result)
old = read_json(BASE / 'cases-r004.json')
old_result = module.materialize(old, parent)
require([row['id'] for row in result['cases']] == [row['id'] for row in old_result['cases']], 'CASE_IDENTITY_ORDER')
require([row['id'] for row in result['traces']] == [row['id'] for row in old_result['traces']], 'TRACE_IDENTITY_ORDER')
require([row['id'] for row in result['resource_slots']] == [row['id'] for row in old_result['resource_slots']], 'SLOT_IDENTITY_ORDER')
require(all(result['materialized_fixtures'][key] == value for key, value in old_result['materialized_fixtures'].items()), 'OLD_50_FIXTURE_DRIFT')
require(len(result['materialized_fixtures']) == len(old_result['materialized_fixtures']) + 1 == 51, 'ONE_ADDED_FIXTURE')
require(data['parent_ref'] == old['parent_ref'], 'INHERITANCE_PARENT_DRIFT')
require(data['inherit_fields'] == [key for key in old['inherit_fields'] if key != 'resource_slots'], 'INHERITANCE_FIELD_DELTA')
for key in data['inherit_fields']:
    require(result[key] == old_result[key], 'INHERITED_FIELD_DRIFT:' + key)
require(data['r002_trace_evolution'] == old['r002_trace_evolution'], 'OLD_EVOLUTION_DRIFT')
require(data['compensation_document_edit_policy'] == old['compensation_document_edit_policy'], 'SAVE_POLICY_DRIFT')
require(data['design_ref'] == old['design_ref'], 'ACCEPTED_DESIGN_DRIFT')

trace_changes = []
for prior, current in zip(old_result['traces'], result['traces']):
    if prior != current:
        trace_changes.append({'trace_id': current['id'], 'delta': pointers(prior, current)})
    else:
        require(prior['fixture_sha256'] == current['fixture_sha256'], 'UNCHANGED_TRACE_FIXTURE_DRIFT')
require(len(trace_changes) == 6, 'ONLY_SIX_TRACE_CHANGES')
require(all('carousel-background-node' in row['trace_id'] or 'carousel-selection-raf' in row['trace_id']
            or row['trace_id'].startswith('S049-RESOURCE-PICTURE/carousel-interval/') for row in trace_changes), 'UNAUTHORIZED_TRACE_CHANGE')
for trace in result['traces']:
    if trace['case_id'].startswith('S049-OWNER-UNMANAGED') or trace['parameters'].get('slot_id', '').endswith('/slider-pointerdown-off'):
        require(trace == next(row for row in old_result['traces'] if row['id'] == trace['id']), 'UNMANAGED_OR_SLIDER_ORACLE_DRIFT')
for row in data['fixture_templates'] + data['fixture_definitions'] + data['step_sequences'] + data['expectations']:
    require(sum(other['id'] == row['id'] for other in data[next(key for key in ['fixture_templates', 'fixture_definitions', 'step_sequences', 'expectations'] if row in data[key])]) == 1, 'SHARED_ID_COLLISION')
case_rows = {case['id']: case for case in data['cases']}
for trace in result['traces']:
    require(trace['id'] in case_rows[trace['case_id']]['trace_ids'], 'CASE_TRACE_REFERENCE')
require(sum(len(case['trace_ids']) for case in data['cases']) == 733, 'CASE_TRACE_TOTAL')

probe = read_json(OUTPUT / 'creation-probe-r002.json')
picture = next(row for row in probe['observations'] if row['label'] == 'picture-static-carousel-candidate')
picture_traces = [row for row in result['traces'] if row['parameters'].get('slot_id') == 'picture/carousel-interval']
require(len(picture_traces) == 2, 'PICTURE_TWO_ORDERS')
require(all(row['fixture_sha256'] == picture['materialized_fixture_sha256'] for row in picture_traces), 'PROBED_FIXTURE_NOT_FROZEN')
require(picture['active_timer_created'] and picture['candidate_timer_absent'], 'PICTURE_CREATION_PHASE')
require(picture['fixture_original_unchanged'], 'PICTURE_SOURCE_FIXTURE_MUTATED')
require(probe['source_stable'], 'PROBE_SOURCE_DRIFT')
absence = read_json(OUTPUT / 'absence-release-probe-r001.json')
require(absence['source_stable'] and len(absence['observations']) == 2, 'ABSENCE_PROBE_ORDERS')
require(all(row['actual_release_api_calls'] == 0 for row in absence['observations']), 'ABSENT_RESOURCE_RELEASE_CALL')
slider = [row for row in probe['observations'] if row['classification'] == 'required_release_not_attempted_candidate']
require(len(slider) == 4, 'SLIDER_FOUR_IDS')
require(all(row['registered_target_count'] > 0 and row['registration_identity_valid']
            and row['dispose_and_unmount_completed'] and row['matching_remove_api_attempts_before_control'] == 0
            and row['retained_original_callback_count_before_control'] == row['registered_target_count']
            and all(control['matching_remove_observed'] and control['callback_cleared'] for control in row['remove_api_observer_positive_control_after_measurement'])
            for row in slider), 'SLIDER_CANDIDATE_NECESSARY_EVIDENCE')

negative_controls = []


def semantic_negative(name, mutate):
    candidate = copy.deepcopy(result)
    mutate(candidate)
    conflicts = module.semantic_conflicts(candidate)
    require(bool(conflicts), 'NEGATIVE_ACCEPTED:' + name)
    negative_controls.append({'name': name, 'rejected': True, 'conflict_kinds': sorted({row['kind'] for row in conflicts})})


picture_fixture_id = picture_traces[0]['fixture_id']
owned_trace = next(row for row in result['traces'] if row['parameters'].get('resource_applicability') == 'conditional_absence')
owned_index = result['traces'].index(owned_trace)
semantic_negative('picture-threshold-true', lambda candidate: candidate['materialized_fixtures'][picture_fixture_id]['chart']['senior']['threshold'].update(enable=True))
semantic_negative('picture-no-carousel-enable', lambda candidate: candidate['materialized_fixtures'][picture_fixture_id]['creation_setup']['element']['carousel'].update(enable=False))
semantic_negative('picture-no-url', lambda candidate: candidate['materialized_fixtures'][picture_fixture_id]['creation_setup']['element']['propValue'].update(urlList=[]))
semantic_negative('picture-canvas-mode', lambda candidate: candidate['materialized_fixtures'][picture_fixture_id]['creation_setup'].update(showPosition='canvas'))
semantic_negative('owned-fake-bar-caller', lambda candidate: candidate['materialized_fixtures'][owned_trace['fixture_id']]['chart'].update(type='bar'))
semantic_negative('absent-resource-fault-enabled', lambda candidate: candidate['traces'][owned_index]['parameters'].update(fault={'timing': 'before-effect'}))
semantic_negative('absent-resource-expected-created', lambda candidate: candidate['traces'][owned_index]['expected'].update(resource_created=True))
semantic_negative('legacy-positive-protection-removed', lambda candidate: candidate['traces'][owned_index]['parameters'].update(positive_counterpart_trace_ids=[]))

for name in ['duplicate-trace', 'omitted-trace', 'unknown-trace', 'argv-drift']:
    candidate = copy.deepcopy(data)
    if name == 'duplicate-trace':
        candidate['traces'][1]['id'] = candidate['traces'][0]['id']
    elif name == 'omitted-trace':
        candidate['traces'].pop()
    elif name == 'unknown-trace':
        candidate['traces'][0]['id'] = 'S049-UNKNOWN'
    else:
        candidate['traces'][0]['argv'][-1] = 'S049-UNKNOWN'
    try:
        materialized = module.materialize(candidate, parent)
        candidate['materialized_registry_sha256'] = module.canonical_sha(materialized['traces'])
        module.validate(candidate, parent, materialized)
    except (ValueError, KeyError) as error:
        negative_controls.append({'name': name, 'rejected': True, 'error': str(error)})
    else:
        raise ValueError('NEGATIVE_ACCEPTED:' + name)
optimized = subprocess.run([sys.executable, '-B', '-O', str(OUTPUT / 'materialize-r005.py'), '--check'], capture_output=True, text=True)
require(optimized.returncode != 0 and 'OPTIMIZED_PYTHON_FORBIDDEN' in optimized.stderr, 'OPTIMIZED_PYTHON_SILENT_PASS')
negative_controls.append({'name': 'python-O', 'rejected': True, 'exit_code': optimized.returncode, 'stderr': optimized.stderr})

argv_rows = []
for previous, trace in zip(old_result['traces'], result['traces']):
    require(trace['argv'] == previous['argv'], 'ARGV_NOT_PRESERVED')
    require(trace.get('child_argv') == previous.get('child_argv'), 'CHILD_ARGV_NOT_PRESERVED')
    argv_rows.append({'trace_id': trace['id'], 'argv': trace['argv'], 'child_argv': trace.get('child_argv'), 'unchanged': True})
write_json('all-733-argv-r005.json', {'rows': argv_rows, 'count': 733, 'all_unchanged': True})
write_json('exact-delta-r005.json', {'compact_package_delta': pointers(old, data), 'materialized_trace_changes': trace_changes,
                                     'old_50_fixtures_byte_value_unchanged': True, 'all_733_ids_and_argv_unchanged': True})
write_json('semantic-check-r005.json', {
    'summary': summary, 'designer_self_check': True, 'independent_validation': False,
    'only_six_trace_changes': True, 'old_50_fixtures_preserved': True, 'all_inherited_policy_fields_preserved': True,
    'negative_controls': negative_controls, 'negative_control_count': len(negative_controls),
    'matrix_evidence_counts': dict(Counter(row['evidence_class'] for row in data['resource_slot_creation_matrix'])),
    'formal_r005_traces_executed': 0, 'independent_input_validation': 'pending'
})
print(json.dumps({'summary': summary, 'changed_traces': len(trace_changes), 'negative_controls_rejected': len(negative_controls), 'r005_formal_traces_executed': 0}))
