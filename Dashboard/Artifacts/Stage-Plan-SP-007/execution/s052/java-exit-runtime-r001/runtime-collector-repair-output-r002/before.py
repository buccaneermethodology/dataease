#!/usr/bin/python3
"""四个固定case的宿主采集/一次故障操作；当前只交付，不执行。"""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import stat
import subprocess
import sys
import time

REPO = Path('/Users/xiaomei/Documents/projects/dataease')
BASE = REPO / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/java-exit-runtime-r001'
OUTPUT = BASE / 'runtime-preparation-output-r001'
LEAVES = {'J-NORMAL': 'normal-r001', 'J-EARLY': 'missing-required-config-r001', 'J-UNEXPECTED-TERM': 'controlled-term-before-intent-r001', 'J-SENSITIVITY': 'sensitivity-private-copy-r001'}


def require(value, fingerprint):
    if not value:
        raise RuntimeError(fingerprint)


def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def private(path, directory=False):
    path = Path(path)
    info = path.lstat()
    require(not path.is_symlink() and path.resolve() == path and stat.S_IMODE(info.st_mode) == (0o700 if directory else 0o600), 'PRIVATE_PATH_REQUIRED')
    require(stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode), 'PRIVATE_PATH_KIND')
    return info


def record(path):
    private(path)
    return json.loads(Path(path).read_text())


def optional_record(path):
    try:
        value = record(path)
        return value if isinstance(value, dict) else {}
    except Exception:
        return {}  # 缺坏见证仍保留raw EOF，不将其补成有效记录。


def write_once(path, value):
    private(Path(path).parent, True)
    fd = os.open(str(path), os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'w') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write('\n')


def eof(path):
    path = Path(path)
    before = private(path)
    with path.open('rb') as stream:
        opened = os.fstat(stream.fileno())
        data = stream.read()
        ended = os.fstat(stream.fileno())
    after = private(path)
    fields = lambda x: (x.st_dev, x.st_ino, x.st_size, x.st_mtime_ns)
    require(fields(before) == fields(opened) == fields(ended) == fields(after) and len(data) == ended.st_size, 'EOF_CHANGED_DURING_READ')
    return data.decode('utf-8'), {'path': str(path), 'dev': str(after.st_dev), 'ino': str(after.st_ino), 'bytes_read': len(data), 'stable_at_read_window': True, 'all_future_writes': 'Unknown', 'content_digest': 'not_recorded'}


def inject_once(process, request, root):
    """仅未来故障两case：在collector内等barrier；不接管标准owner。"""
    evidence = root / 'evidence'
    barrier_path = evidence / 'ready-barrier.json'
    deadline = time.monotonic() + 240
    while not barrier_path.exists():
        require(process.poll() is None, 'CLI_ENDED_BEFORE_BARRIER')
        require(time.monotonic() < deadline, 'BARRIER_NOT_OBSERVED_WITHIN_FIXED_WINDOW')
        time.sleep(0.05)
    require(process.poll() is None, 'CLI_NOT_LIVE_AT_BARRIER')
    init = record(evidence / 'java-run-init.json')
    start = record(evidence / 'java-start.json')
    barrier = record(barrier_path)
    identity = request['expected_identity']
    require(init.get('identity') == start.get('identity') == barrier.get('identity') == identity, 'FAULT_RUN_IDENTITY_MISMATCH')
    require(init.get('cli_pid') == process.pid == start.get('cli_pid') == barrier.get('cli_pid'), 'FAULT_CLI_PID_MISMATCH')
    observer = start.get('observer_pid')
    child = start.get('child_pid')
    require(type(observer) is int and type(child) is int and min(observer, child) > 0 and len({process.pid, observer, child}) == 3, 'FAULT_ROLE_PIDS')
    require(start.get('observer_ppid') == process.pid and barrier.get('observer_pid') == observer and barrier.get('child_pid') == child and start.get('spawn_observed') is True, 'FAULT_PARENT_OR_BARRIER_MISMATCH')
    require(not (evidence / 'java-terminal.json').exists(), 'FAULT_TERMINAL_ALREADY_EXISTS')
    collector = private(request['stderr_path'])
    require(init.get('collector') == {'path': request['stderr_path'], 'dev': str(collector.st_dev), 'ino': str(collector.st_ino)}, 'FAULT_COLLECTOR_MISMATCH')
    require(b'Terminating the WebServer' not in Path(request['stderr_path']).read_bytes(), 'FRAMEWORK_STOP_ALREADY_VISIBLE')
    # 指定三个PID的只读OS查询；不扫描/管理进程组，不只凭PID存在认领。
    ps_argv = ['/bin/ps', '-ww', '-p', ','.join(map(str, [process.pid, observer, child])), '-o', 'pid=,ppid=,args=']
    snapshot = subprocess.run(ps_argv, capture_output=True, text=True, env={'PATH': '/usr/bin:/bin'})
    require(snapshot.returncode == 0 and not snapshot.stderr, 'FAULT_OS_IDENTITY_UNAVAILABLE')
    rows = {}
    for line in snapshot.stdout.splitlines():
        parts = line.strip().split(None, 2)
        require(len(parts) == 3 and parts[0].isdigit() and parts[1].isdigit(), 'FAULT_PS_ROW_INVALID')
        rows[int(parts[0])] = {'ppid': int(parts[1]), 'args': parts[2]}
    require(set(rows) == {process.pid, observer, child}, 'FAULT_PS_ROLE_SET')
    require(rows[process.pid]['ppid'] == os.getpid() and rows[observer]['ppid'] == process.pid and rows[child]['ppid'] == observer, 'FAULT_OS_PARENT_CHAIN')
    expected_argv = {process.pid: request['cli']['argv'], observer: request['observer_argv'], child: request['java']['argv_with_executable']}
    require(all(rows[pid]['args'] == ' '.join(argv) for pid, argv in expected_argv.items()), 'FAULT_OS_COMMAND_MISMATCH')
    require(process.poll() is None and not (evidence / 'java-terminal.json').exists(), 'FAULT_BECAME_TERMINAL')
    require(b'Terminating the WebServer' not in Path(request['stderr_path']).read_bytes(), 'FAULT_LATE_FRAMEWORK_STOP')
    operation = {'actor': 'authorized fixed host collector', 'actor_pid': os.getpid(), 'case_id': request['case_id'], 'run_id': identity['run_id'], 'binding_sha256': identity['binding_sha256'], 'cli_pid': process.pid, 'observer_pid': observer, 'java_pid': child, 'signal': 'SIGTERM', 'signal_count_planned': 1, 'os_parent_chain_and_bound_commands_checked': True, 'ps_argv': ps_argv, 'validated_at': utc(), 'group_signal': False, 'kernel_sender_and_PID_reuse_race': 'Unknown'}
    write_once(evidence / 'fault-intent.json', operation)
    os.kill(child, signal.SIGTERM)  # 唯一一次、仅精确绑定Java PID；无retry/forward/组信号。
    operation['send_returned_at'] = utc()
    operation['signal_send_calls'] = 1
    write_once(evidence / 'fault-receipt.json', operation)


def main():
    os.umask(0o077)
    require(len(sys.argv) == 3 and sys.argv[1] in LEAVES and re.fullmatch(r'[a-f0-9]{64}', sys.argv[2]), 'FIXED_CASE_AND_EXTERNAL_REQUEST_SHA_REQUIRED')
    case = sys.argv[1]
    request_path = OUTPUT / 'control' / case / 'execution-request.json'
    private(request_path)
    require(hashlib.sha256(request_path.read_bytes()).hexdigest() == sys.argv[2], 'REQUEST_DRIFT')
    request = record(request_path)
    root = BASE / LEAVES[case]
    require(request.get('case_id') == case and request.get('root') == str(root), 'REQUEST_CASE_ROOT_MISMATCH')
    evidence = root / 'evidence'
    outcome = {'case_id': case, 'request_sha256': sys.argv[2], 'started_at': utc(), 'cli_started': False, 'actual_cli_returncode': None, 'status': 'not_run', 'Java_raw_from_host': 'Unknown; only observer terminal can supply raw', 'full_group_cleanup': 'Unknown'}
    process = None
    code = 1
    stage = 'preflight'
    try:
        for path in [root, evidence]:
            private(path, True)
        for item in request['input_refs']:
            path = Path(item['path'])
            require(path.is_file() and not path.is_symlink() and path.stat().st_size == item['bytes'] and hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], 'INPUT_SOURCE_TOOL_DRIFT')
        for name in request['initially_absent']:
            require(not os.path.lexists(name), 'RESULT_ALREADY_EXISTS')
        listener = subprocess.run(['/usr/sbin/lsof', '-nP', '-iTCP:' + str(request['port']), '-sTCP:LISTEN'], capture_output=True, text=True, env={'PATH': '/usr/bin:/bin'})
        require(listener.returncode == 1 and not listener.stdout and not listener.stderr, 'PORT_NOT_CONFIRMED_FREE')
        for name in ['metadata', 'engine', 'cache', 'logs', 'work/null']:
            private(root / name, True)
            require(not list((root / name).iterdir()), 'ROOT_NO_LONGER_FRESH')
        policy = record(request['policy_path'])
        config_a = root / 'config/application.yml'
        config_b = root / 'home/opt/dataease3.0/config/application.yml'
        private(config_a)
        private(config_b)
        require(config_a.read_bytes() == config_b.read_bytes(), 'DUAL_CONFIG_CHANGED')
        config = record(config_a)
        expected = {x['key']: x['planned_value_or_policy'] for x in policy['config_key_map'] if x['key'] not in ['dataease.default-pwd', 'dataease.default-link-pwd']}
        require(len(policy['config_key_map']) == 28 and set(config) == set(expected), 'CONFIG_KEYS_CHANGED')
        for key, value in expected.items():
            if key == 'server.port':
                require(config[key] == request['port'], 'CONFIG_PORT_CHANGED')
            elif key == 'spring.datasource.username':
                require(isinstance(config[key], str) and re.fullmatch(r's052_[a-f0-9]{16}', config[key]), 'PRINCIPAL_SHAPE')
            elif key == 'spring.datasource.password':
                require(isinstance(config[key], str) and re.fullmatch(r'[a-f0-9]{64}', config[key]), 'SECRET_SHAPE')
            else:
                require(config[key] == value, 'CONFIG_POLICY_CHANGED')
        for name in ['substitule.json', 'share-secret.json']:
            require(record(root / 'credentials' / name) == {}, 'INITIAL_CREDENTIAL_CHANGED')
        require(not (root / 'config/required-missing.yml').exists(), 'REQUIRED_MISSING_CONFIG_NOW_EXISTS')
        write_once(evidence / 'host-operation.json', {'case_id': case, 'request_sha256': sys.argv[2], 'started_at': utc(), 'single_cli_invocation': True})
        stdout_fd = os.open(request['stdout_path'], os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        try:
            stderr_fd = os.open(request['stderr_path'], os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
            try:
                stage = 'standard_cli'
                process = subprocess.Popen(request['cli']['argv'], cwd=request['cli']['cwd'], env=request['cli']['env_exact'], stdin=subprocess.DEVNULL, stdout=stdout_fd, stderr=stderr_fd)
                outcome['cli_started'] = True
                outcome['cli_pid'] = process.pid
                outcome['cli_started_at'] = utc()
                if request['controlled_fault']:
                    try:
                        inject_once(process, request, root)
                    except Exception as error:
                        outcome['fault_operation_failed'] = True
                        outcome['fault_failure_class'] = type(error).__name__
                outcome['actual_cli_returncode'] = process.wait()
                outcome['cli_finished_at'] = utc()
            finally:
                os.close(stderr_fd)
        finally:
            os.close(stdout_fd)
        stage = 'records_and_eof'
        gate = optional_record(evidence / 'java-gate.json')
        terminal = optional_record(evidence / 'java-terminal.json')
        report = optional_record(evidence / 'playwright-report.json')
        windows = []
        texts = []
        for path in [Path(request['stdout_path']), Path(request['stderr_path']), root / 'logs/info.log', root / 'logs/error.log']:
            if not path.exists():
                windows.append({'path': str(path), 'exists': False})
                continue
            text, window = eof(path)
            texts.append(text)
            window['exists'] = True
            window['initialization_error_count'] = sum(any(re.search(pattern, line, re.I) for pattern in request['initialization_error_patterns']) for line in text.splitlines())
            window['ERROR_line_count'] = sum(bool(re.search(r'\bERROR\b', line)) for line in text.splitlines())
            windows.append(window)
        identities_match = terminal.get('identity') == gate.get('identity') == request['expected_identity']
        pair = (terminal.get('exit') or {}).get('pair')
        close_pair = (terminal.get('close') or {}).get('pair')
        raw_valid = terminal.get('exit_observed') is True and terminal.get('close_observed') is True and pair == close_pair
        allowed_stop = pair in [{'code': 143, 'signal': None}, {'code': None, 'signal': 'SIGTERM'}]
        stats = report.get('stats', {})
        fixed_log_inventory = sorted(path.name for path in (root / 'logs').iterdir()) == ['error.log', 'info.log']
        normal_env = fixed_log_inventory and len(windows) == 4 and all(w.get('exists') and w.get('stable_at_read_window') and w.get('initialization_error_count') == 0 and w.get('ERROR_line_count') == 0 for w in windows)
        standard_one_passed = stats.get('expected') == 1 and all(stats.get(k) == 0 for k in ['unexpected', 'skipped', 'flaky'])
        passed = identities_match and raw_valid and outcome['actual_cli_returncode'] == request['expected']['CLI'] and gate.get('reason') in request['expected']['source_gate_reasons']
        if case == 'J-EARLY':
            missing_marker = any(str(root / 'config/required-missing.yml') in t and 'does not exist' in t for t in texts)
            passed = passed and pair == {'code': 1, 'signal': None} and gate.get('accepted') is False and stats.get('expected') == 0 and missing_marker
        else:
            passed = passed and allowed_stop and normal_env and standard_one_passed and gate.get('original_status') == 'passed'
            if case == 'J-NORMAL':
                passed = passed and gate.get('accepted') is True and gate.get('status') == 'passed'
            else:
                passed = passed and gate.get('accepted') is False and gate.get('status') == 'failed' and (evidence / 'fault-receipt.json').exists() and not outcome.get('fault_operation_failed')
        write_once(evidence / 'host-eof-observations.json', {'files': windows, 'standard_stats': {k: stats.get(k) for k in ['expected', 'unexpected', 'skipped', 'flaky']}, 'normal_environment_observed': normal_env, 'early_environment':'expected invalid config' if case == 'J-EARLY' else None, 'source_gate_reason_actual': gate.get('reason'), 'design_semantic_label': request['expected']['design_gate_label'], 'Java_pair_from_observer': pair, 'exit_close_equal': raw_valid, 'candidate_matches_frozen_case': bool(passed), 'full_group_OS_sender_all_IO': 'Unknown'})
        outcome['status'] = 'case_observed_candidate_pending_independent_validation' if passed else 'not_ready_or_expectation_mismatch'
        code = 0 if passed else 1
    except Exception as error:
        outcome['status'] = 'not_ready'
        outcome['failure_stage'] = stage
        outcome['failure_class'] = type(error).__name__
    finally:
        # 故障核验失败也由标准CLI自己的生命周期结束，不另发信号或重启。
        if process is not None and process.poll() is None:
            outcome['actual_cli_returncode'] = process.wait()
        outcome['finished_at'] = utc()
        outcome['collector_exit_code'] = code
        write_once(evidence / 'host-cli-result.json', outcome)
    print('S052_JAVA_CASE_HOST_RECEIPT_WRITTEN')
    return code


if __name__ == '__main__':
    sys.exit(main())
