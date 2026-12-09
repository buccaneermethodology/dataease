"""只执行选定helper AST和自有四raw；无main/fault/subprocess/真实root I/O。"""
import ast
import copy
import datetime
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile

os.umask(0o077)
HERE = Path(__file__).resolve().parent
candidate = HERE / 'fixed-host-command.py'
tree = ast.parse(candidate.read_text())
names = {'require', 'utc', 'private', 'record', 'optional_record', 'write_once', 'eof', 'compare_case', 'read_log_inventory', 'collect_case_evidence'}
nodes = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in names]
namespace = {'datetime': datetime, 'hashlib': None, 'json': json, 'os': os, 'Path': Path, 're': re, 'stat': stat}
exec(compile(ast.Module(body=nodes, type_ignores=[]), str(candidate), 'exec'), namespace)
assert 'main' not in namespace and 'inject_once' not in namespace and 'subprocess' not in namespace and 'BASE' not in namespace
TEMPLATES = {case: json.loads((HERE / 'control' / case / 'execution-request.json').read_text()) for case in ['J-NORMAL', 'J-EARLY', 'J-UNEXPECTED-TERM', 'J-SENSITIVITY']}
results = []


def baseline(case):
    early = case == 'J-EARLY'
    normal = case == 'J-NORMAL'
    identity = {'run_id': 'SYNTHETIC_ONLY', 'case_id': case}
    pair = {'code': 1 if early else 143, 'signal': None}
    gate = {'identity': identity, 'accepted': normal, 'status': 'passed' if normal else 'failed', 'original_status': 'failed' if early else 'passed', 'reason': 'expected_java_stop_observed' if normal else 'JAVA_PAIR_REJECTED' if early else 'TERM_OBSERVATION_NOT_UNIQUE'}
    terminal = {'identity': identity, 'exit_observed': True, 'close_observed': True, 'exit': {'pair': pair}, 'close': {'pair': copy.deepcopy(pair)}}
    report = {'stats': {'expected': 0 if early else 1, 'unexpected': 0, 'skipped': 0, 'flaky': 0}, 'suites': [] if early else [{'title': 'fixed.spec.mjs', 'specs': [{'title': 'fixed test', 'tests': [{'status': 'expected', 'results': [{'status': 'passed'}]}]}]}], 'errors': [{'message': 'Error: Process from config.webServer exited early.', 'stack': 'Error: Process from config.webServer exited early.'}] if early else []}
    return {'gate': gate, 'terminal': terminal, 'report': report, 'cli': 1 if case in ['J-EARLY', 'J-UNEXPECTED-TERM'] else 0, 'fault_failed': False, 'fault_receipt': case in ['J-UNEXPECTED-TERM', 'J-SENSITIVITY']}


def probe(case, name, data, expected=False, mutate_files=None, app_logs=None, inject_eof=None, inject_inventory=False, inject_comparison=False):
    root = Path(tempfile.mkdtemp(prefix='synthetic-', dir=HERE))
    original_eof = namespace['eof']
    original_inventory = namespace['read_log_inventory']
    original_comparison = namespace['compare_case']
    try:
        root.chmod(0o700)
        evidence, logs = root / 'evidence', root / 'logs'
        evidence.mkdir(mode=0o700)
        logs.mkdir(mode=0o700)
        for key, name_file in [('gate', 'java-gate.json'), ('terminal', 'java-terminal.json'), ('report', 'playwright-report.json')]:
            path = evidence / name_file
            path.write_text(json.dumps(data[key]))
            path.chmod(0o600)
        if data['fault_receipt']:
            (evidence / 'fault-receipt.json').write_text('{"synthetic_only":true}')
            (evidence / 'fault-receipt.json').chmod(0o600)
        raw = [evidence / 'stdout.txt', evidence / 'stderr.txt', logs / 'info.log', logs / 'error.log']
        if app_logs is None:
            app_logs = [] if case == 'J-EARLY' else ['info.log', 'error.log']
        for path in raw:
            if path.parent == logs and path.name not in app_logs:
                continue
            path.write_text('ERROR Config data resource file [' + str(root / 'config/required-missing.yml') + '] does not exist\n' if case == 'J-EARLY' and path == raw[0] else '')
            path.chmod(0o600)
        request = copy.deepcopy(TEMPLATES[case])
        request.update({'root': str(root), 'stdout_path': str(raw[0]), 'stderr_path': str(raw[1]), 'expected_identity': {'run_id': 'SYNTHETIC_ONLY', 'case_id': case}})
        if mutate_files:
            mutate_files(evidence, logs, raw)
        if inject_eof:
            index, failure = inject_eof
            def observed_eof(path):
                if str(path) == str(raw[index]):
                    raise failure('synthetic read-window fault')
                return original_eof(path)
            namespace['eof'] = observed_eof
        if inject_inventory:
            def unavailable(_):
                raise PermissionError('synthetic inventory failure')
            namespace['read_log_inventory'] = unavailable
        if inject_comparison:
            def invalid(*args):
                raise TypeError('synthetic comparison failure')
            namespace['compare_case'] = invalid
        got = namespace['collect_case_evidence'](evidence, request, data['cli'], data['fault_failed'])
        assert got is expected, (case, name)
        payload = json.loads((evidence / 'host-eof-observations.json').read_text())
        assert len(payload['files']) == 4 and [x['path'] for x in payload['files']] == list(map(str, raw)), (case, name)
        assert payload['candidate_matches_frozen_case'] is expected
        assert stat.S_IMODE((evidence / 'host-eof-observations.json').stat().st_mode) == 0o600
        if not inject_comparison:
            assert 'comparison_failure_class' not in payload['comparison'], (case, name, payload['comparison'])
        results.append({'case': case, 'name': name, 'passed': True, 'matches': got, 'raw_attempts': 4, 'EOF_persisted': True, 'invalid_sections': payload['comparison'].get('invalid_sections')})
    finally:
        namespace['eof'] = original_eof
        namespace['read_log_inventory'] = original_inventory
        namespace['compare_case'] = original_comparison
        shutil.rmtree(root)


def change(value, path, replacement, missing=False):
    owner = value
    for key in path[:-1]:
        owner = owner[key]
    if missing:
        del owner[path[-1]]
    else:
        owner[path[-1]] = replacement


for case in TEMPLATES:
    probe(case, 'fixed-literal-positive', baseline(case), True)
    if case != 'J-EARLY':
        data = baseline(case)
        for key in ['exit', 'close']:
            data['terminal'][key]['pair'] = {'code': None, 'signal': 'SIGTERM'}
        probe(case, 'allowed-raw-SIGTERM-positive', data, True)
    paths = [['report', 'stats', key] for key in ['expected', 'unexpected', 'skipped', 'flaky']]
    paths += [['terminal', key] for key in ['exit', 'close', 'exit_observed', 'close_observed', 'identity']]
    paths += [['terminal', side, 'pair'] for side in ['exit', 'close']]
    paths += [['terminal', side, 'pair', key] for side in ['exit', 'close'] for key in ['code', 'signal']]
    paths += [['gate', key] for key in ['accepted', 'status', 'original_status', 'reason', 'identity']]
    paths += [['report', key] for key in ['stats', 'errors', 'suites']]
    for path in paths:
        values = [('missing', None, True), ('null', None, False), ('list', [], False), ('object', {}, False), ('string', 'wrong', False), ('bool-true', True, False), ('bool-false', False, False), ('float', 1.0, False)]
        if path[:2] == ['report', 'stats'] and len(path) == 3:
            original = baseline(case)['report']['stats'][path[-1]]
            values += [('negative-count', -1, False), ('failed-count', 0 if original else 1, False)]
        original = baseline(case)
        for key in path:
            original = original[key]
        for tag, replacement, missing in values:
            if not missing and replacement == original and type(replacement) is type(original):
                continue
            data = baseline(case)
            change(data, path, replacement, missing)
            probe(case, 'shape ' + repr(path) + ' ' + tag, data)
    for value in [True, False, 1.0, 0.0, '1', None, [], {}, 0 if baseline(case)['cli'] else 1]:
        data = baseline(case)
        data['cli'] = value
        probe(case, 'strict-CLI ' + repr(value) + ' ' + type(value).__name__, data)
    for key in ['gate', 'terminal', 'report']:
        for value in [None, [], 'wrong', True, 1]:
            data = baseline(case)
            data[key] = value
            probe(case, 'top ' + key + ' ' + type(value).__name__, data)
        filename = {'gate': 'java-gate.json', 'terminal': 'java-terminal.json', 'report': 'playwright-report.json'}[key]
        for action in ['missing', 'bad-json']:
            def mutate(e, logs, raw, filename=filename, action=action):
                path = e / filename
                path.unlink() if action == 'missing' else path.write_text('{')
            probe(case, 'record-file ' + key + ' ' + action, baseline(case), mutate_files=mutate)
    for index in range(4):
        for action in ['missing', 'decode', 'mode', 'symlink']:
            def mutate(e, logs, raw, index=index, action=action):
                path = raw[index]
                if action == 'missing':
                    path.unlink()
                elif action == 'decode':
                    path.write_bytes(b'\xff')
                elif action == 'mode':
                    path.chmod(0o644)
                else:
                    path.unlink()
                    path.symlink_to(raw[(index + 1) % 4])
            probe(case, 'raw ' + str(index) + ' ' + action, baseline(case), expected=case == 'J-EARLY' and index >= 2 and action == 'missing', mutate_files=mutate, app_logs=['info.log', 'error.log'])
        for failure in [PermissionError, RuntimeError]:
            probe(case, 'raw ' + str(index) + ' injected ' + failure.__name__, baseline(case), inject_eof=(index, failure), app_logs=['info.log', 'error.log'])
    probe(case, 'inventory-error-with-four-readable-raw', baseline(case), inject_inventory=True, app_logs=['info.log', 'error.log'])
    probe(case, 'comparison-error-still-four-EOF', baseline(case), inject_comparison=True)

case = 'J-EARLY'
for names_app in [['info.log'], ['error.log'], ['info.log', 'error.log']]:
    probe(case, 'missing-app-log-remains-legal ' + repr(names_app), baseline(case), True, app_logs=names_app)
for message in ['Error: unrelated failure', '', 'Error: WebServer timeout', 'Error: Process from config.webServer was not able to start. Exit code: 0']:
    data = baseline(case)
    data['report']['errors'] = [{'message': message}]
    probe(case, 'wrong-setup-message ' + message, data)
for errors in [[], [None], [[]], ['error'], [{}], [{'message': None}], [{'message': False}], [{'message': []}], [{'message': 'Error: Process from config.webServer exited early.'}, {'message': 'Error: unrelated'}]]:
    data = baseline(case)
    data['report']['errors'] = errors
    probe(case, 'setup-errors-shape ' + repr(errors), data)
data = baseline(case)
data['report']['suites'] = [{'specs': [{'tests': [{'results': [{'status': 'failed'}]}]}]}]
probe(case, 'actual-test-execution-not-before-ready', data)
data = baseline(case)
data['terminal']['exit']['pair'] = {'code': True, 'signal': None}
data['terminal']['close']['pair'] = {'code': True, 'signal': None}
probe(case, 'bool-raw-on-both-sides-not-int-one', data)
probe(case, 'missing-config-diagnostic-absent', baseline(case), mutate_files=lambda e, logs, raw: raw[0].write_text('unrelated startup failure'))
for case in ['J-NORMAL', 'J-UNEXPECTED-TERM', 'J-SENSITIVITY']:
    data = baseline(case)
    data['report']['errors'] = [{'message': 'synthetic global error'}]
    probe(case, 'nonempty-standard-global-errors', data)
    data = baseline(case)
    data['report']['suites'] = []
    probe(case, 'missing-normal-test-suite', data)
    probe(case, 'extra-log-inventory', baseline(case), mutate_files=lambda e, logs, raw: (logs / 'extra.log').write_text(''))
for case in ['J-UNEXPECTED-TERM', 'J-SENSITIVITY']:
    for flag in ['fault_receipt', 'fault_failed']:
        data = baseline(case)
        data[flag] = False if flag == 'fault_receipt' else True
        probe(case, 'fault-qualification ' + flag, data)

assert not any(path.is_dir() for path in HERE.glob('synthetic-*'))
(HERE / 'synthetic-check-results.json').write_text(json.dumps({'synthetic_only': True, 'selected_helper_functions': sorted(node.name for node in nodes), 'main_fault_subprocess_real_root_network_signal_invoked': False, 'temporary_dirs_finally_removed': True, 'checks': results}, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'checks': len(results), 'passed': len(results), 'failed': 0, 'synthetic_only': True, 'no_main_fault_subprocess_real_roots_network_signal': True}))
