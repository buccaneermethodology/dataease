"""本候选一次性证据采集：只调用固定标准CLI，不是维护包runner。"""
from pathlib import Path
import datetime, hashlib, json, os, shutil, subprocess, sys, tempfile, time

REPO = Path(__file__).resolve().parent
# Resolve from this fixed evidence location, never accept an arbitrary executable/command.
while not (REPO / 'core/core-frontend/tests/quality/s052-tooling/package.json').is_file():
    if REPO.parent == REPO:
        raise RuntimeError('fixed repository unavailable')
    REPO = REPO.parent
PACKAGE = REPO / 'core/core-frontend/tests/quality/s052-tooling'
NODE = Path('/Users/xiaomei/.nvm/versions/node/v24.21.0/bin/node')
OUT = Path(__file__).resolve().parent
CASES = {
    'red': ('natural_seven_after_ready', None, 'webserver/playwright.config.mjs'),
    'A': ('natural_seven_after_ready', None, 'webserver/playwright.application-exit.config.mjs'),
    'B0': ('natural_leader_descendant', '0', 'webserver/playwright.application-exit.config.mjs'),
    'B7': ('natural_leader_descendant', '7', 'webserver/playwright.application-exit.config.mjs'),
    'C': ('ready_and_expected_shutdown', None, 'webserver/playwright.application-exit.config.mjs'),
    'D': ('natural_seven_before_ready', None, 'webserver/playwright.application-exit.config.mjs'),
    'E-lease': ('lease_global_timeout', None, 'webserver/playwright.application-exit.config.mjs'),
    'E-parent': ('parent_error_and_group_unknown', None, 'webserver/playwright.application-exit.config.mjs'),
    'H-kill': ('TERM_then_KILL', None, 'webserver/playwright.application-exit.config.mjs'),
    'sensitivity': ('natural_seven_after_ready', None, 'webserver/playwright.application-exit.config.mjs')
}
label = sys.argv[1]
case_id, leader, config = CASES[label]
destination = OUT / 'runs-r001' / label
destination.mkdir(parents=True, exist_ok=False)
root = Path(tempfile.mkdtemp(prefix='de-quality-s052-exit-', dir='/private/tmp'))
(root / 'tmp').mkdir(mode=0o700)
env = {'PATH': str(NODE.parent) + ':/usr/bin:/bin', 'LANG': 'en_US.UTF-8', 'TZ': 'UTC',
       'TMPDIR': str(root / 'tmp'), 'PWTEST_CACHE_DIR': str(root / 'pw-cache'),
       'S052_RUN_ROOT': str(root), 'S052_CASE_ID': case_id}
if leader is not None:
    env['S052_LEADER_EXIT'] = leader
package = PACKAGE
mutation = None
if label == 'sensitivity':
    package = root / 'sensitive-package'
    package.mkdir(mode=0o700)
    shutil.copytree(PACKAGE / 'webserver', package / 'webserver')
    shutil.copy2(PACKAGE / 'package.json', package / 'package.json')
    (package / 'node_modules').symlink_to(PACKAGE / 'node_modules', target_is_directory=True)
    p = package / 'webserver/application-exit-reporter.mjs'
    before = p.read_text()
    needle = 'return { status: outcome.final_status }'
    if before.count(needle) != 1:
        raise RuntimeError('single sensitivity site changed')
    after = before.replace(needle, 'return { status: result.status }')
    p.write_text(after)
    mutation = {'kind': '独立私密源码副本只取消gate最终状态传播，工作区原源不变',
                'before_sha256': hashlib.sha256(before.encode()).hexdigest(),
                'after_sha256': hashlib.sha256(after.encode()).hexdigest(),
                'before': needle, 'after': 'return { status: result.status }'}
    (destination / 'sensitivity.patch.json').write_text(json.dumps(mutation, ensure_ascii=False, indent=2) + '\n')
    (destination / 'mutated-reporter.mjs').write_text(after)
argv = [str(NODE), str(package / 'node_modules/@playwright/test/cli.js'), 'test', '--config=' + str(package / config)]
started = time.monotonic()
command = {'argv': argv, 'cwd': str(package), 'env_keys': sorted(env),
           'task_env': {k:v for k,v in env.items() if k.startswith('S052_')},
           'at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'label': label,
           'case_id': case_id, 'leader_variant': leader, 'browser_requested': False}
(destination / 'command.json').write_text(json.dumps(command, ensure_ascii=False, indent=2) + '\n')
proc = subprocess.Popen(argv, cwd=package, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                        text=True, start_new_session=True)
operator_timeout = False
try:
    stdout, stderr = proc.communicate(timeout=10)
except subprocess.TimeoutExpired:
    operator_timeout = True
    proc.terminate()  # Only this Popen child; no group scan or unknown PID signals.
    try:
        stdout, stderr = proc.communicate(timeout=2)
    except subprocess.TimeoutExpired:
        proc.kill()
        stdout, stderr = proc.communicate(timeout=2)
(destination / 'stdout.txt').write_text(stdout)
(destination / 'stderr.txt').write_text(stderr)
(destination / 'raw-cli-exit.json').write_text(json.dumps({'exit':proc.returncode,'operator_timeout':operator_timeout,
    'cli_pid':proc.pid,'at_utc':datetime.datetime.now(datetime.timezone.utc).isoformat()})+'\n')

def read_json(name):
    p=root/name
    return json.loads(p.read_bytes()) if p.is_file() else None

def known_pids():
    ids=set()
    p=root/'application-start.json'
    if p.is_file():
        x=json.loads(p.read_bytes())
        ids.update(x[k] for k in ['observer_pid','child_pid'] if isinstance(x.get(k),int))
    p=root/'events.ndjson'
    if p.is_file():
        for line in p.read_text().splitlines():
            x=json.loads(line)
            if isinstance(x.get('pid'),int):ids.add(x['pid'])
            if isinstance(x.get('child_pid'),int):ids.add(x['child_pid'])
    return sorted(ids)

def observe(ids):
    rows=[]
    for pid in ids:
        run=subprocess.run(['/bin/ps','-p',str(pid),'-o','pid=,ppid=,pgid=,stat='],capture_output=True,text=True,timeout=2)
        rows.append({'pid':pid,'ps_exit':run.returncode,'stdout':run.stdout.strip(),'stderr':run.stderr.strip()})
    return rows
ids=known_pids()
immediate=observe(ids)
# All toy/descendant processes are self-limited to 4s; this wait is not a cleanup proof.
time.sleep(max(0, 4.8-(time.monotonic()-started)))
final=observe(known_pids())
for name in ['application-start.json','application-terminal.json','application-gate.json','events.ndjson','playwright-report.json']:
    p=root/name
    if p.is_file():shutil.copy2(p,destination/name)
if (root/'test-results').exists():shutil.copytree(root/'test-results',destination/'test-results')
gate=read_json('application-gate.json'); terminal=read_json('application-terminal.json')
result={'label':label,'case_id':case_id,'leader_variant':leader,'raw_cli_exit':proc.returncode,
        'operator_timeout':operator_timeout,'immediate_known_pid_observation':immediate,
        'after_self_limit_known_pid_observation':final,'full_group_cleanup':'Unknown',
        'tmp_root':str(root),'application_gate':gate,'terminal':terminal,'sensitivity_mutation':mutation,
        'elapsed_seconds':time.monotonic()-started}
shutil.rmtree(root)
result['tmp_removed']=not root.exists()
(destination/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'label':label,'raw_cli_exit':proc.returncode,'terminal':terminal,'gate':gate,
                  'tmp_removed':result['tmp_removed'],'known_pids_after_limit':final},ensure_ascii=False))
