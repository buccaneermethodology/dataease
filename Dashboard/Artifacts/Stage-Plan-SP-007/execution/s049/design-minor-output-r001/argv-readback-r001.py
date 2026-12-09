import argparse
import copy
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--mutation', choices=['unknown-trace', 'duplicate-trace', 'omitted-trace'])
args = parser.parse_args()
output = Path(__file__).resolve().parent
base = output.parent
module_path = base / 'design-repair-output-r002/materialize-r003.py'
namespace = {'__name__': 'materializer_library', '__file__': str(module_path)}
exec(compile(module_path.read_text(), str(module_path), 'exec'), namespace)
data, parent = namespace['read_package'](base / 'cases-r004.json')
old = json.loads((base / 'cases-r003.json').read_text())
if args.mutation == 'unknown-trace':
    data['traces'][0]['id'] = 'S049-UNKNOWN-TRACE'
elif args.mutation == 'duplicate-trace':
    data['traces'][1]['id'] = data['traces'][0]['id']
elif args.mutation == 'omitted-trace':
    data['traces'].pop()
assert [t['id'] for t in data['traces']] == [t['id'] for t in old['traces']], 'TRACE_IDENTITY_UNKNOWN_DUPLICATE_OR_OMISSION'
result = namespace['materialize'](data, parent)
summary = namespace['validate'](data, parent, result)
old_materialized = namespace['materialize'](old, parent)
old_rows = {t['id']: t for t in old_materialized['traces']}
c2_rows = {r['historical_case_id']: r for r in result['c2_case_evolution']}
rows = []
for index, trace in enumerate(result['traces']):
    argv = trace['argv']
    if argv[1] == 'tests/quality/s049-paste-reliability/check.mjs':
        expected = ['node', argv[1], '--case', trace['case_id'], '--trace', trace['id']]
        contract = 'cases-r002.json#/formal_harness_argv_contract'
        kind = 's049-registry'
    else:
        assert argv[1] == 'tests/quality/s049-paste-reliability/c2-current.mjs', 'UNKNOWN_ENTRY'
        parameters = trace['parameters']
        historical = parameters['historical_case_id']
        scenario = parameters['scenario']
        expected = ['node', argv[1], '--case', historical, '--scenario', scenario]
        assert historical in c2_rows and trace['id'] in c2_rows[historical]['current_trace_ids']
        contract = 'cases-r002.json#/c2_case_evolution/' + str(list(c2_rows).index(historical))
        kind = 'c2-current'
    assert argv == expected, 'ARGV_MISMATCH:' + trace['id']
    prior = old_rows[trace['id']]
    assert trace.get('child_argv') == prior.get('child_argv'), 'CHILD_ARGV_DRIFT'
    child_source = None
    if trace.get('child_argv'):
        child_source = 'core/core-frontend/' + trace['child_argv'][1]
        assert (base.parents[4] / child_source).exists(), 'CHILD_ENTRY_SOURCE_MISSING'
    rows.append({'index': index, 'trace_id': trace['id'], 'case_id': trace['case_id'],
        'argv': argv, 'expected_argv': expected, 'argv_match': True, 'entry_kind': kind,
        'argv_json_pointer': '/traces/' + str(index) + '/argv', 'entry_contract_source': contract,
        'fixture_id': trace['fixture_id'], 'fixture_sha256': trace['fixture_sha256'],
        'child_argv': trace.get('child_argv'), 'child_argv_match_parent': True, 'child_source': child_source})
assert len(rows) == 733
report = {'schema_version': 's049_full_argv_readback_v1', 'summary': summary,
    'all_733_argv_match': True, 'entry_kinds': {kind: sum(r['entry_kind'] == kind for r in rows)
        for kind in ['s049-registry', 'c2-current']},
    'unchanged_child_argv_count': sum(bool(r['child_argv']) for r in rows), 'rows': rows,
    'formal_business_traces_executed': 0, 'claim': '机械命令/继承来源读回，未运行未来测试入口'}
(output / 'all-733-argv-r001.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k: report[k] for k in ['summary', 'all_733_argv_match', 'entry_kinds', 'unchanged_child_argv_count']}, ensure_ascii=False))
