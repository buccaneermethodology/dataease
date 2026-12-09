"""只提取候选pure/file helpers；AST不含main、subprocess或真实路径常量。"""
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
names = {'now', 'require', 'directory', 'regularIdentity', 'regular', 'write_once', 'read_json', 'read_observation', 'eof_read', 'error_counts', 'validate_observations', 'log_inventory', 'collect_final_evidence'}
nodes = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in names]
assert 'main' not in [node.name for node in nodes]
namespace = {'datetime': datetime, 'json': json, 'os': os, 'Path': Path, 're': re, 'stat': stat}
exec(compile(ast.Module(body=nodes, type_ignores=[]), str(candidate), 'exec'), namespace)
assert 'subprocess' not in namespace and 'BASE' not in namespace and 'BACKEND' not in namespace
request_original = json.loads((HERE.parent / 'backend-preparation-output-r001/execution-request.json').read_text())
patterns = request_original['initialization_error_patterns']
results = []


def network(first=True):
    count = 1 if first else 0
    return {'requestCount': 4, 'loginPostCount': count, 'loginResponseCount': count, 'loginResponseHttpOkCount': count, 'dekeyResponseHttpOkCount': count, 'deniedBusinessMutationCount': 0, 'deniedExternalCount': 0, 'requestFailureCount': 0, 'teardownRequestFailureCount': 0, 'moduleHttpFailureCount': 0, 'pageErrorCount': 0, 'websocketCount': 0}


def baseline():
    common = {'schema_version': 's052_frontend_identity_case_observation_v1', 'actualResult': 'observed_pass_bounded_case_candidate', 'primaryFailureStage': None, 'cleanupFailureCount': 0, 'emptyTokenBootstrapObserved': True}
    first = {**common, 'caseId': 'FI01', 'storageStateMode0600': True, 'freshContextRealUidOidAndCacheStoreConsistent': True, 'login': {'modulesLoaded': True, 'dekeyReady': True, 'encryptionReady': True, 'actualLoginResolved': True, 'tokenReturned': True, 'cacheWrittenByRealModule': True}, 'network': [network(), network(False)]}
    second = {**common, 'caseId': 'FI02', 'login': {'modulesLoaded': True, 'dekeyReady': True, 'encryptionReady': True, 'actualLoginResolved': False, 'tokenReturned': False, 'cacheWrittenByRealModule': False, 'applicationRejected': True, 'wrongPasswordMessageMatched': True, 'cacheTokenAbsent': True}, 'network': [network()]}
    fixture = {'schema_version': 's052_owned_vite_fixture_observation_v1', 'created': True, 'listened': True, 'closeReturned': True, 'ownedHttpServerNotListening': True, 'setupOrUseFailed': False, 'cleanupFailed': False}
    report = {'stats': {'expected': 2, 'unexpected': 0, 'skipped': 0, 'flaky': 0}, 'errors': []}
    return [first, second, fixture, report]


def event(message='用户名或密码错误', throwable_message=False, logger='i.d.exception.GlobalExceptionHandler', method='deExceptionHandler', top=None):
    top = top or 'io.dataease.exception.DEException: ' + message
    msg = top if throwable_message else message
    return '2026-11-27 00:00:00.000 ERROR --- [http-exec-1] ' + logger + ' : Method[' + method + '][' + msg + ']\n' + top + '\n\tat io.dataease.substitute.permissions.login.SubstituleLoginServer.localLogin(SubstituleLoginServer.java:40) ~[classes/:?]\n'


FILENAMES = ['fi01-identity-observations.json', 'fi02-identity-observations.json', 'vite-fixture-observations.json', 'playwright-report.json']


def check_files(label, values, expected, mutate_files=None):
    root = Path(tempfile.mkdtemp(prefix='synthetic-', dir=HERE))
    try:
        root.chmod(0o700)
        evidence, logs = root / 'evidence', root / 'logs'
        evidence.mkdir(mode=0o700)
        logs.mkdir(mode=0o700)
        for name, value in zip(FILENAMES, values):
            path = evidence / name
            path.write_text(json.dumps(value))
            path.chmod(0o600)
        raw = [evidence / 'stdout.txt', evidence / 'stderr.txt', logs / 'info.log', logs / 'error.log']
        for path in raw:
            path.write_text(event() if path.name == 'error.log' else '')
            path.chmod(0o600)
        request = {'stdout_path': str(raw[0]), 'stderr_path': str(raw[1]), 'initialization_error_patterns': patterns}
        if mutate_files:
            mutate_files(evidence, logs, raw)
        got = namespace['collect_final_evidence'](evidence, logs, request, 0)
        assert got is expected, label
        payload = json.loads((evidence / 'final-eof-observations.json').read_text())
        assert len(payload['files']) == 4, label
        assert [x['path'] for x in payload['files']] == list(map(str, raw)), label
        assert payload['candidate_gate'] == ('observed_bounded_candidate' if expected else 'not_ready'), label
        assert stat.S_IMODE((evidence / 'final-eof-observations.json').stat().st_mode) == 0o600
        results.append({'name': label, 'passed': True, 'candidate': got, 'four_raw_attempts': len(payload['files']), 'eof_persisted': True})
    finally:
        shutil.rmtree(root)


check_files('literal-current-protocol-positive', baseline(), True)


def change_path(values, path, value, delete=False):
    owner = values
    for key in path[:-1]:
        owner = owner[key]
    if delete:
        del owner[path[-1]]
    else:
        owner[path[-1]] = value


# 明确列出全部当前消费叶子/容器，不借实施函数反射生成oracle。
paths = []
for index in [0, 1]:
    for key in ['schema_version', 'caseId', 'actualResult', 'primaryFailureStage', 'cleanupFailureCount', 'emptyTokenBootstrapObserved', 'login', 'network']:
        paths.append([index, key])
    login_keys = ['modulesLoaded', 'dekeyReady', 'encryptionReady', 'actualLoginResolved', 'tokenReturned', 'cacheWrittenByRealModule']
    if index == 1:
        login_keys += ['applicationRejected', 'wrongPasswordMessageMatched', 'cacheTokenAbsent']
    for key in login_keys:
        paths.append([index, 'login', key])
    if index == 0:
        paths += [[index, 'storageStateMode0600'], [index, 'freshContextRealUidOidAndCacheStoreConsistent']]
    for context_index in range(2 if index == 0 else 1):
        paths.append([index, 'network', context_index])
        for key in ['requestCount', 'loginPostCount', 'loginResponseCount', 'loginResponseHttpOkCount', 'dekeyResponseHttpOkCount', 'deniedBusinessMutationCount', 'deniedExternalCount', 'requestFailureCount', 'teardownRequestFailureCount', 'moduleHttpFailureCount', 'pageErrorCount', 'websocketCount']:
            paths.append([index, 'network', context_index, key])
for key in ['schema_version', 'created', 'listened', 'closeReturned', 'ownedHttpServerNotListening', 'setupOrUseFailed', 'cleanupFailed']:
    paths.append([2, key])
paths += [[3, 'stats'], [3, 'errors']]
for key in ['expected', 'unexpected', 'skipped', 'flaky']:
    paths.append([3, 'stats', key])

for path in paths:
    initial = baseline()
    original = initial
    for key in path:
        original = original[key]
    variants = [('missing', None, True)]
    if original is None:
        variants += [(name, value, False) for name, value in [('boolean', False), ('number', 0), ('string', ''), ('array', []), ('object', {})]]
    else:
        variants += [(name, value, False) for name, value in [('null', None), ('string', 'wrong'), ('boolean-type', not original if type(original) is bool else True), ('array-type', []), ('object-type', {}), ('float', 1.5)]]
        if type(original) is int:
            variants.append(('negative-count', -1, False))
            if path[-1] in ['expected', 'requestCount', 'loginPostCount', 'loginResponseCount', 'loginResponseHttpOkCount', 'dekeyResponseHttpOkCount', 'deniedBusinessMutationCount', 'deniedExternalCount', 'requestFailureCount', 'moduleHttpFailureCount', 'pageErrorCount', 'cleanupFailureCount', 'unexpected', 'skipped', 'flaky']:
                # 第二context的dekey允许任意非负值，只在此用负数拒绝；其余必要计数变失败值。
                if not (path[-1] == 'dekeyResponseHttpOkCount' and len(path) > 3 and path[2] == 1):
                    variants.append(('failed-count', 0 if original > 0 else 1, False))
        if path == [3, 'errors']:
            variants.append(('nonempty-errors', [{'message': 'synthetic global error'}], False))
    for tag, value, delete in variants:
        # 容器合法空值已在其它变体覆盖；不能把errors=[]这一合法值断言为失败。
        if not delete and value == original and type(value) is type(original):
            continue
        values = baseline()
        change_path(values, path, value, delete)
        qualified = namespace['validate_observations'](*values)
        assert qualified['valid'] is False, (path, tag)
        check_files('field ' + repr(path) + ' ' + tag, values, False)

for index in range(4):
    for label, value in [('null', None), ('list', []), ('string', 'bad'), ('number', 1), ('boolean', False), ('empty-object', {})]:
        values = baseline()
        values[index] = value
        check_files('top ' + str(index) + ' ' + label, values, False)
    for label in ['missing', 'bad-json']:
        def mutate(evidence, logs, raw, index=index, label=label):
            path = evidence / FILENAMES[index]
            path.unlink() if label == 'missing' else path.write_text('{')
        check_files('top file ' + str(index) + ' ' + label, baseline(), False, mutate)

check_files('inventory-extra-file-four-readable-raw', baseline(), False, lambda e, logs, raw: (logs / 'extra.log').write_text(''))
old_inventory = namespace['log_inventory']
try:
    def unavailable(_):
        raise PermissionError('synthetic inventory failure')
    namespace['log_inventory'] = unavailable
    check_files('injected-inventory-error-four-readable-raw', baseline(), False)
finally:
    namespace['log_inventory'] = old_inventory

def missing_logs(evidence, logs, raw):
    raw[2].unlink()
    raw[3].unlink()
    logs.rmdir()
check_files('inventory-missing-still-four-raw-attempts', baseline(), False, missing_logs)
for index in range(4):
    for fault in ['missing', 'mode', 'symlink']:
        def mutate(evidence, logs, raw, index=index, fault=fault):
            path = raw[index]
            if fault == 'missing':
                path.unlink()
            elif fault == 'mode':
                path.chmod(0o644)
            else:
                path.unlink()
                path.symlink_to(raw[(index + 1) % 4])
        check_files('raw ' + str(index) + ' ' + fault, baseline(), False, mutate)

for message in ['用户名或密码错误', '用戶名或密碼錯誤', 'Username or password is incorrect']:
    for throwable in [False, True]:
        text = event(message, throwable)
        counts = namespace['error_counts'](text, patterns, True)
        assert counts['expected_wrong_password_error_events'] == 1 and counts['unclassified_ERROR_lines_or_events'] == 0
        check_files('current-handler-log-positive ' + message + ' ' + str(throwable), baseline(), True, lambda e, logs, raw, text=text: raw[3].write_text(text))
        results.append({'name': 'pure current-handler log ' + message + ' ' + str(throwable), 'passed': True, 'classification': counts})

bad_logs = {
    'other-logger': event(logger='io.dataease.storage.StorageFailure'),
    'other-method': event(method='unexpectedMethod'),
    'nested-cause-same-handler': event() + 'Caused by: io.dataease.exception.DEException: 用户名或密码错误\n',
    'other-top-error': event(top='java.lang.RuntimeException: unexpected storage failure') + 'Caused by: io.dataease.exception.DEException: 用户名或密码错误\n',
    'other-logger-wrapped-cause': event(logger='storage.Other', top='java.lang.RuntimeException: failure') + 'Caused by: io.dataease.exception.DEException: 用户名或密码错误\n',
    'suppressed': event() + '\tSuppressed: io.dataease.exception.DEException: 用户名或密码错误\n',
    'missing-top': event().split('\n')[0] + '\n',
    'wrong-top-message': event().replace('DEException: 用户名或密码错误', 'DEException: unexpected failure'),
    'empty-header-message': event().replace('Method[deExceptionHandler][用户名或密码错误]', ''),
    'unknown-header': 'ERROR unknown format\nio.dataease.exception.DEException: 用户名或密码错误\n',
    'mixed-event': event() + event(logger='other.Logger'),
    'initialization-in-block': event() + '\tat io.dataease.Fail to init engine connection(Source.java:1)\n'
}
for label, text in bad_logs.items():
    counts = namespace['error_counts'](text, patterns, True)
    assert counts['unclassified_ERROR_lines_or_events'] > 0 or counts['initialization_fingerprint_lines'] > 0, label
    check_files('log reject ' + label, baseline(), False, lambda e, logs, raw, text=text: raw[3].write_text(text))
    results.append({'name': 'pure log reject ' + label, 'passed': True, 'classification': counts})

assert not any(path.is_dir() for path in HERE.glob('synthetic-*'))
(HERE / 'synthetic-check-results.json').write_text(json.dumps({'synthetic_only': True, 'selected_helpers': sorted(node.name for node in nodes), 'candidate_main_subprocess_or_real_environment_invoked': False, 'temporary_directories_finally_removed': True, 'checks': results}, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'checks': len(results), 'passed': len(results), 'failed': 0, 'synthetic_only': True, 'no_main_subprocess_real_environment_network_signal': True}))
