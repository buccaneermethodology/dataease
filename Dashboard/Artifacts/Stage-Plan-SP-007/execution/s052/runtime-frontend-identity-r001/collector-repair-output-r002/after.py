#!/usr/bin/python3
"""仅本次FI01/FI02标准CLI的一次宿主采集操作；本文件交付时不执行。"""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
BASE = REPO / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-identity-r001'
REQUEST = BASE / 'backend-preparation-output-r001/execution-request.json'
BOUND_REQUEST_SHA = 'd84477eacbad6d2308b47049b8747cf37f01b2ca7e38bd6bf2d0e5aa2ffb21a6'
EVIDENCE = BASE / 'run-r001/evidence'
BACKEND = BASE / 'run-r001/backend'


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def require(value, fingerprint):
    if not value:
        raise RuntimeError(fingerprint)


def directory(path):
    path = Path(path)
    info = path.lstat()
    require(stat.S_ISDIR(info.st_mode) and not path.is_symlink() and path.resolve() == path and stat.S_IMODE(info.st_mode) == 0o700, 'PRIVATE_DIRECTORY_REQUIRED')


def regular(path, mode=None):
    path = Path(path)
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and not path.is_symlink() and path.resolve() == path, 'REGULAR_FILE_REQUIRED')
    require(mode is None or stat.S_IMODE(info.st_mode) == mode, 'PRIVATE_FILE_MODE_REQUIRED')
    return info


def write_once(path, value):
    directory(Path(path).parent)
    descriptor = os.open(str(path), os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
    with os.fdopen(descriptor, 'w') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write('\n')


def read_json(path):
    regular(path, 0o600)
    return json.loads(Path(path).read_text())


def read_observation(path):
    try:
        return read_json(path), {'read_json': True}
    except Exception as error:
        return None, {'read_json': False, 'failure_class': type(error).__name__}


def eof_read(path):
    """CLI返回后一次完整读取，核读取窗口EOF；不宣称未来不再写或全组清理。"""
    path = Path(path)
    before = regular(path, 0o600)
    with path.open('rb') as stream:
        opened = os.fstat(stream.fileno())
        data = stream.read()
        ended = os.fstat(stream.fileno())
    after = regular(path, 0o600)
    identity = lambda item: (item.st_dev, item.st_ino, item.st_size, item.st_mtime_ns)
    stable = identity(before) == identity(opened) == identity(ended) == identity(after) and len(data) == ended.st_size
    require(stable, 'EOF_WINDOW_CHANGED')
    return data.decode('utf-8'), {'path': str(path), 'dev': str(after.st_dev), 'ino': str(after.st_ino), 'bytes_read': len(data), 'eof_at_read_window': True, 'stable_during_read': True, 'future_writes_or_full_group': 'Unknown', 'secret_or_log_content_digest': 'not_recorded'}


def error_counts(text, patterns, allow_wrong_password):
    # 只消除当前logback控制台的SGR与标准webServer逐行前缀；不建通用日志解析器。
    lines = [re.sub(r'\x1b\[[0-9;]*m', '', line) for line in text.splitlines()]
    lines = [line[len('[WebServer] '):] if line.startswith('[WebServer] ') else line for line in lines]
    init = sum(any(re.search(pattern, line, re.I) for pattern in patterns) for line in lines)
    expected = 0
    unclassified = 0
    header = re.compile(r'^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3} +(INFO|WARN|ERROR|DEBUG|TRACE) +--- +\[[^\r\n\]]+\] +(\S+) +: (.*)$')
    matches = {index: header.fullmatch(line) for index, line in enumerate(lines)}
    starts = [index for index, match in matches.items() if match]
    starts.append(len(lines))
    covered_errors = set()
    messages = ['用户名或密码错误', '用戶名或密碼錯誤', 'Username or password is incorrect']
    # %logger{40}对当前44字符类名的有限缩写；其它logger或未知格式不豁免。
    logger = 'i.d.exception.GlobalExceptionHandler'
    frame = re.compile(r'^\s+at [\w.$/]+\([^\r\n]*\)(?: ~?\[[^\r\n]*\])?$')
    for first, last in zip(starts, starts[1:]):
        match = matches[first]
        if match.group(1) != 'ERROR':
            continue
        block = '\n'.join(lines[first:last])
        covered_errors.add(first)
        continuation = [line for line in lines[first + 1:last] if line.strip()]
        known_top = False
        for message in messages:
            top = 'io.dataease.exception.DEException: ' + message
            expected_messages = ['Method[deExceptionHandler][' + message + ']', 'Method[deExceptionHandler][' + top + ']']
            if match.group(2) == logger and match.group(3) in expected_messages and continuation and continuation[0] == top:
                known_top = all(frame.fullmatch(line) or re.fullmatch(r'\s*\.\.\. \d+ (?:common frames omitted|more)', line) for line in continuation[1:])
        if allow_wrong_password is True and known_top and not any(re.search(p, block, re.I) for p in patterns):
            expected += 1
        else:
            unclassified += 1
    unclassified += sum(bool(re.search(r'\bERROR\b', line)) and index not in covered_errors for index, line in enumerate(lines))
    return {'initialization_fingerprint_lines': init, 'expected_wrong_password_error_events': expected, 'unclassified_ERROR_lines_or_events': unclassified}


def validate_observations(fi01, fi02, fixture, report):
    """仅固定writer的必要持久观察组合；浏览器/业务完整assert仍由绑定spec承担。"""
    def object_is(value):
        return isinstance(value, dict)

    def flags(value, true=(), false=()):
        return object_is(value) and all(value.get(key) is True for key in true) and all(value.get(key) is False for key in false)

    def integer(value, minimum=0):
        return type(value) is int and value >= minimum

    def case_valid(value, case_id):
        if not flags(value, ['emptyTokenBootstrapObserved']):
            return False
        if value.get('schema_version') != 's052_frontend_identity_case_observation_v1' or value.get('caseId') != case_id or value.get('actualResult') != 'observed_pass_bounded_case_candidate':
            return False
        if 'primaryFailureStage' not in value or value['primaryFailureStage'] is not None or not integer(value.get('cleanupFailureCount')) or value['cleanupFailureCount'] != 0:
            return False
        login = value.get('login')
        if not flags(login, ['modulesLoaded', 'dekeyReady', 'encryptionReady']):
            return False
        if case_id == 'FI01':
            if not flags(login, ['actualLoginResolved', 'tokenReturned', 'cacheWrittenByRealModule']) or not flags(value, ['storageStateMode0600', 'freshContextRealUidOidAndCacheStoreConsistent']):
                return False
        elif not flags(login, ['applicationRejected', 'wrongPasswordMessageMatched', 'cacheTokenAbsent'], ['actualLoginResolved', 'tokenReturned', 'cacheWrittenByRealModule']):
            return False
        networks = value.get('network')
        if not isinstance(networks, list) or len(networks) != (2 if case_id == 'FI01' else 1):
            return False
        count_keys = ['requestCount', 'loginPostCount', 'loginResponseCount', 'loginResponseHttpOkCount', 'dekeyResponseHttpOkCount', 'deniedBusinessMutationCount', 'deniedExternalCount', 'requestFailureCount', 'teardownRequestFailureCount', 'moduleHttpFailureCount', 'pageErrorCount', 'websocketCount']
        zero_keys = ['deniedBusinessMutationCount', 'deniedExternalCount', 'requestFailureCount', 'moduleHttpFailureCount', 'pageErrorCount']
        for index, item in enumerate(networks):
            if not object_is(item) or not all(integer(item.get(key)) for key in count_keys) or any(item[key] != 0 for key in zero_keys) or item['requestCount'] < 1:
                return False
            login_count = 1 if index == 0 else 0
            if any(item[key] != login_count for key in ['loginPostCount', 'loginResponseCount', 'loginResponseHttpOkCount']) or (index == 0 and item['dekeyResponseHttpOkCount'] < 1):
                return False
        return True

    first = case_valid(fi01, 'FI01')
    second = case_valid(fi02, 'FI02')
    fixture_valid = flags(fixture, ['created', 'listened', 'closeReturned', 'ownedHttpServerNotListening'], ['setupOrUseFailed', 'cleanupFailed']) and fixture.get('schema_version') == 's052_owned_vite_fixture_observation_v1'
    stats = report.get('stats') if object_is(report) else None
    stats_valid = object_is(stats) and all(integer(stats.get(key)) for key in ['expected', 'unexpected', 'skipped', 'flaky']) and stats['expected'] == 2 and all(stats[key] == 0 for key in ['unexpected', 'skipped', 'flaky'])
    errors_valid = object_is(report) and isinstance(report.get('errors'), list) and len(report['errors']) == 0
    valid = {'FI01': first, 'FI02': second, 'fixture': fixture_valid, 'stats': stats_valid, 'report_errors': errors_valid}
    return {'valid': all(valid.values()), 'allow_wrong_password': second, 'invalid_sections': [key for key, ok in valid.items() if not ok], 'standard_test_stats': {key: stats.get(key) if object_is(stats) and integer(stats.get(key)) else None for key in ['expected', 'unexpected', 'skipped', 'flaky']}}


def log_inventory(path):
    return sorted(item.name for item in Path(path).iterdir()) == ['error.log', 'info.log']


def collect_final_evidence(evidence, logs, request, cli_returncode):
    evidence, logs = Path(evidence), Path(logs)
    values, reads = [], []
    for name in ['fi01-identity-observations.json', 'fi02-identity-observations.json', 'vite-fixture-observations.json', 'playwright-report.json']:
        value, state = read_observation(evidence / name)
        values.append(value)
        reads.append({'name': name, **state})
    qualification = validate_observations(*values)
    inventory_ok, inventory_failure = False, None
    try:
        inventory_ok = log_inventory(logs)
    except Exception as error:
        inventory_failure = type(error).__name__
    observations = []
    for path in [Path(request['stdout_path']), Path(request['stderr_path']), logs / 'info.log', logs / 'error.log']:
        try:
            text, observation = eof_read(path)
            observation.update(error_counts(text, request['initialization_error_patterns'], qualification['allow_wrong_password']))
        except Exception as error:
            observation = {'path': str(path), 'eof_at_read_window': False, 'read_failure_class': type(error).__name__}
        observations.append(observation)
    passed = type(cli_returncode) is int and cli_returncode == 0 and qualification['valid'] and qualification['allow_wrong_password'] and inventory_ok and all(item.get('eof_at_read_window') is True and item.get('initialization_fingerprint_lines') == 0 and item.get('unclassified_ERROR_lines_or_events') == 0 for item in observations)
    payload = {'read_at': now(), 'finite_read_window_only': True, 'fixed_two_log_inventory': inventory_ok, 'inventory_failure_class': inventory_failure, 'observation_reads': reads, 'qualification': qualification, 'files': observations, 'FI02_expected_wrong_password_qualified': qualification['allow_wrong_password'], 'standard_test_stats': qualification['standard_test_stats'], 'candidate_gate': 'observed_bounded_candidate' if passed else 'not_ready', 'Java_raw': 'Unknown', 'OS_or_future_writes': 'Unknown'}
    write_once(evidence / 'final-eof-observations.json', payload)
    return passed


def main():
    os.umask(0o077)
    # 请求摘要由root在未来runtime卡/准入中绑定，避免request/script自摘要循环。
    require(len(sys.argv) == 2 and sys.argv[1] == BOUND_REQUEST_SHA, 'EXACT_REQUEST_SHA_ARGUMENT_REQUIRED')
    regular(REQUEST, 0o600)
    request_bytes = REQUEST.read_bytes()
    require(hashlib.sha256(request_bytes).hexdigest() == sys.argv[1], 'REQUEST_DRIFT')
    request = json.loads(request_bytes)
    require(request['schema_version'] == 's052_fi_fixed_host_execution_request_v1' and request['run_id'] == 'S052-FI-r001', 'FIXED_REQUEST_REQUIRED')
    receipt = {'run_id': request['run_id'], 'request_sha256': sys.argv[1], 'started_at': now(), 'cli_started': False, 'cli_returncode': None, 'Java_raw': 'Unknown', 'whole_group_cleanup': 'Unknown', 'status': 'not_run'}
    stage = 'preflight'
    exit_code = 1
    try:
        for path in [EVIDENCE, BACKEND, Path(request['cli']['cwd'])]:
            directory(path)
        for item in request['input_refs']:
            path = Path(item['path'])
            regular(path)
            require(path.stat().st_size == item['bytes'] and hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], 'BOUND_SOURCE_TOOL_OR_CONTROL_DRIFT')
        for item in request['package_entry_links']:
            path = Path(item['path'])
            require(path.is_symlink() and str(path.resolve()) == item['target'], 'PACKAGE_TOPOLOGY_DRIFT')
        for name in request['initially_absent']:
            require(not os.path.lexists(name), 'RUNTIME_RESULT_OR_LOG_ALREADY_EXISTS')
        for name in ['metadata', 'engine', 'cache', 'logs']:
            directory(BACKEND / name)
            require(not list((BACKEND / name).iterdir()), 'BACKEND_MUST_STILL_BE_NEW')
        # 配置/凭据只在内存比较策略与形状，绝不保存值或摘要。
        policy = read_json(request['backend_policy_path'])
        config_path = BACKEND / 'config/application.yml'
        fixed_path = BACKEND / 'home/opt/dataease3.0/config/application.yml'
        regular(config_path, 0o600)
        regular(fixed_path, 0o600)
        require(config_path.read_bytes() == fixed_path.read_bytes(), 'DUAL_CONFIG_CHANGED')
        config = read_json(config_path)
        expected = {item['key']: item['planned_value_or_policy'] for item in policy['config_key_map'] if item['key'] not in ['dataease.default-pwd', 'dataease.default-link-pwd']}
        require(len(policy['config_key_map']) == 28 and set(config) == set(expected), 'CONFIG_KEYS_CHANGED')
        for key, value in expected.items():
            if key == 'server.port':
                require(config[key] == 18347, 'CONFIG_PORT_CHANGED')
            elif key == 'spring.datasource.username':
                require(isinstance(config[key], str) and re.fullmatch(r's052_[a-f0-9]{16}', config[key]), 'NEW_PRINCIPAL_SHAPE')
            elif key == 'spring.datasource.password':
                require(isinstance(config[key], str) and re.fullmatch(r'[a-f0-9]{64}', config[key]), 'NEW_SECRET_SHAPE')
            else:
                require(config[key] == value, 'CONFIG_POLICY_CHANGED')
        for name in ['substitule.json', 'share-secret.json']:
            require(read_json(BACKEND / 'credentials' / name) == {}, 'INITIAL_CREDENTIAL_FILE_CHANGED')
        write_once(EVIDENCE / 'host-operation.json', {'request_sha256': sys.argv[1], 'started_at': now(), 'single_invocation': True})
        stage = 'standard_cli'
        stdout_fd = os.open(request['stdout_path'], os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        try:
            stderr_fd = os.open(request['stderr_path'], os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
            try:
                receipt['cli_started'] = True
                receipt['cli_started_at'] = now()
                # 无自制timeout/retry/信号/额外服务，唯一调用标准CLI。
                result = subprocess.run(request['cli']['argv'], cwd=request['cli']['cwd'], env=request['cli']['env_exact'], stdin=subprocess.DEVNULL, stdout=stdout_fd, stderr=stderr_fd)
                receipt['cli_returncode'] = result.returncode
                receipt['cli_finished_at'] = now()
            finally:
                os.close(stderr_fd)
        finally:
            os.close(stdout_fd)
        stage = 'final_eof'
        passed = collect_final_evidence(EVIDENCE, BACKEND / 'logs', request, receipt['cli_returncode'])
        receipt['status'] = 'observed_bounded_candidate_pending_independent_validation' if passed else 'not_ready'
        exit_code = 0 if passed else 1
    except Exception as error:
        # 异常消息可能含请求/秘密；仅保存阶段与固定异常类，不转储内容。
        receipt['status'] = 'not_ready'
        receipt['failure_stage'] = stage
        receipt['failure_class'] = type(error).__name__
    finally:
        receipt['finished_at'] = now()
        receipt['collector_exit_code'] = exit_code
        write_once(EVIDENCE / 'host-cli-result.json', receipt)
    print('S052_FI_HOST_RECEIPT_WRITTEN')
    return exit_code


if __name__ == '__main__':
    sys.exit(main())
