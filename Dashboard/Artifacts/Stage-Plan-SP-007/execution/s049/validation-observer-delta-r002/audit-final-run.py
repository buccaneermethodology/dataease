import collections
import hashlib
import json
import pathlib

repo = pathlib.Path(__file__).resolve().parents[6]
base = repo / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
output = pathlib.Path(__file__).parent
builder = base / 'test-observer-repair-output-r002'
report_path = builder / 'full-733-r001/stdout'
suite_path = builder / 'full-733-r001/command.json'
if not suite_path.is_file():
    raise SystemExit('完整suite结果尚未落盘')
report = json.loads(report_path.read_text())
suite = json.loads(suite_path.read_text())
registry = json.loads((output / 'materialized-registry-r001.json').read_text())
previous_registry = json.loads((base / 'validation-observer-delta-r001/materialized-registry-r001.json').read_text())
root = pathlib.Path((output / 'tmp-location.txt').read_text().strip())
sha = lambda raw: hashlib.sha256(raw).hexdigest()
rows = report['results']
identities = []
for trace, row in zip(registry['traces'], rows):
    identities.append({
        'id': row['id'],
        'match': all(row.get(key) == trace.get(key) for key in ['id', 'case_id', 'fixture_id', 'fixture_sha256', 'argv']),
        'run_match': row.get('run_id') == report['run_id'],
        'source_match': row.get('test_source_fingerprint') == report['test_source_fingerprint']
    })
refs = [ref for row in rows for ref in row.get('source_refs', [])] + report['test_source_refs']
source_mismatches = []
for ref in refs:
    path = root / ref['path']
    actual = sha(path.read_bytes()) if path.is_file() else None
    if actual != ref['sha256']:
        source_mismatches.append({'path': ref['path'], 'expected': ref['sha256'], 'actual': actual})
missing = collections.defaultdict(list)
for row in rows:
    for predicate in row.get('predicate_results', []):
        if predicate.get('status') == 'not_observed':
            missing[predicate.get('gap_kind', 'unknown')].append({
                'id': row['id'], 'predicate': predicate['predicate'],
                'applicability': predicate.get('applicability'),
                'reason': predicate.get('reason')
            })
summary = {
    'source_report': str(report_path.relative_to(repo)), 'source_report_sha256': sha(report_path.read_bytes()),
    'source_report_bytes': report_path.stat().st_size,
    'counts': {key: report.get(key) for key in ['run_id', 'test_source_fingerprint', 'selected', 'executed', 'passed', 'business_red', 'structural_gaps', 'observation_gap_traces', 'applicable_observation_gap_traces', 'resource_structure_gap_traces', 'policy_unobserved', 'execution_errors', 'source_drift', 'overall_verdict']},
    'registry_exactly_equal_previous': registry == previous_registry,
    'all_733_identity': len(rows) == 733 and all(all(item[key] for key in ['match', 'run_match', 'source_match']) for item in identities),
    'identities': identities,
    'source_ref_count': len(refs), 'unique_source_paths': len({ref['path'] for ref in refs}), 'source_mismatches': source_mismatches,
    'gap_kind_counts': {key: {'predicates': len(values), 'traces': len({item['id'] for item in values})} for key, values in missing.items()},
    'missing_predicates': dict(missing),
    'formal_command': {key: suite.get(key) for key in ['archive_sha256','mode','argv','cwd','started_at','finished_at','elapsed_seconds','execution_limits','exit','error','error_code','signal','stdout_bytes','stderr_bytes','source_stable']},
    'policy_coverage': report['policy_coverage']
}
(output / 'final-run-audit-r001.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in summary.items() if key not in ['identities', 'missing_predicates', 'policy_coverage']}, ensure_ascii=False))
