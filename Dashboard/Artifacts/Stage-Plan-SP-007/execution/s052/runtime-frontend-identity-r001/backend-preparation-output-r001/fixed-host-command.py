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


def optional_observation(path):
    try:
        value = read_json(path)
        return value if isinstance(value, dict) else {}
    except Exception:
        return {}  # 缺/坏观察不是通过；仍读取已有raw的完整EOF。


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
    lines = text.splitlines()
    init = sum(any(re.search(pattern, line, re.I) for pattern in patterns) for line in lines)
    expected = 0
    unclassified = 0
    # 日志事件边界来自当前logback时间/level格式；不把整个ERROR文件豁免。
    header = re.compile(r'\d{4}-\d\d-\d\d \d\d:\d\d:\d\d[.,]\d{3}.*?\b(?:INFO|WARN|ERROR|DEBUG|TRACE)\b')
    starts = [index for index, line in enumerate(lines) if header.search(line)]
    starts.append(len(lines))
    covered_errors = set()
    wrong = re.compile(r'io\.dataease\.exception\.DEException: (?:用户名或密码错误|用戶名或密碼錯誤|Username or password is incorrect)(?:\s|$)')
    for first, last in zip(starts, starts[1:]):
        if not re.search(r'\bERROR\b', lines[first]):
            continue
        block = '\n'.join(lines[first:last])
        covered_errors.add(first)
        if allow_wrong_password and wrong.search(block) and not any(re.search(p, block, re.I) for p in patterns):
            expected += 1
        else:
            unclassified += 1
    unclassified += sum(bool(re.search(r'\bERROR\b', line)) and index not in covered_errors for index, line in enumerate(lines))
    return {'initialization_fingerprint_lines': init, 'expected_wrong_password_error_events': expected, 'unclassified_ERROR_lines_or_events': unclassified}


def main():
    os.umask(0o077)
    # 请求摘要由root在未来runtime卡/准入中绑定，避免request/script自摘要循环。
    require(len(sys.argv) == 2 and re.fullmatch(r'[a-f0-9]{64}', sys.argv[1]), 'EXACT_REQUEST_SHA_ARGUMENT_REQUIRED')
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
        fi01 = optional_observation(EVIDENCE / 'fi01-identity-observations.json')
        fi02 = optional_observation(EVIDENCE / 'fi02-identity-observations.json')
        fixture = optional_observation(EVIDENCE / 'vite-fixture-observations.json')
        report = optional_observation(EVIDENCE / 'playwright-report.json')
        allow_wrong = fi02.get('login', {}).get('applicationRejected') is True and fi02.get('login', {}).get('wrongPasswordMessageMatched') is True
        actual_logs = sorted(path.name for path in (BACKEND / 'logs').iterdir())
        fixed_log_inventory = actual_logs == ['error.log', 'info.log']
        observations = []
        for path in [Path(request['stdout_path']), Path(request['stderr_path']), BACKEND / 'logs/info.log', BACKEND / 'logs/error.log']:
            try:
                text, observation = eof_read(path)
                observation.update(error_counts(text, request['initialization_error_patterns'], allow_wrong))
            except Exception as error:
                observation = {'path': str(path), 'eof_at_read_window': False, 'read_failure_class': type(error).__name__}
            observations.append(observation)
        stats = report.get('stats', {})
        passed = receipt['cli_returncode'] == 0 and stats.get('expected') == 2 and all(stats.get(key) == 0 for key in ['unexpected', 'skipped', 'flaky'])
        passed = passed and all(case.get('actualResult') == 'observed_pass_bounded_case_candidate' for case in [fi01, fi02])
        passed = passed and fixture.get('closeReturned') is True and fixture.get('ownedHttpServerNotListening') is True and fixture.get('setupOrUseFailed') is False and fixture.get('cleanupFailed') is False
        passed = passed and fixed_log_inventory and all(item.get('eof_at_read_window') is True and item.get('initialization_fingerprint_lines') == 0 and item.get('unclassified_ERROR_lines_or_events') == 0 for item in observations)
        write_once(EVIDENCE / 'final-eof-observations.json', {'read_at': now(), 'finite_read_window_only': True, 'fixed_two_log_inventory': fixed_log_inventory, 'files': observations, 'FI02_expected_wrong_password_qualified': allow_wrong, 'standard_test_stats': {key: stats.get(key) for key in ['expected', 'unexpected', 'skipped', 'flaky']}, 'candidate_gate': 'observed_bounded_candidate' if passed else 'not_ready', 'Java_raw': 'Unknown', 'OS_or_future_writes': 'Unknown'})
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
