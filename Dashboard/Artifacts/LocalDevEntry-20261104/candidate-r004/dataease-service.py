#!/usr/bin/python3
"""既有本机 DataEase 环境的幂等启动与端口退出恢复；只使用标准库。"""
import contextlib
import fcntl
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.request import urlopen

PROJECT = Path('/Users/xiaomei/Documents/projects/dataease')
SERVICE = Path('/Users/xiaomei/opt/dataease3.0')
ENTRY = 'http://127.0.0.1:7070/#/workbranch/index'
JAVA = '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java'


@contextlib.contextmanager
def exclusive_lock(path):
    # Never unlink lock files: kernel ownership, rather than file/PID existence,
    # provides exclusion and releases automatically if the holder exits.
    with open(path, 'a+') as handle:
        os.chmod(path, 0o600)
        try:
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            yield False
            return
        try:
            yield True
        finally:
            fcntl.flock(handle, fcntl.LOCK_UN)


def listening(port):
    try:
        with socket.create_connection(('127.0.0.1', port), timeout=1):
            return True
    except OSError:
        return False


def spawn(args, cwd, name, env=None):
    log = SERVICE / 'logs'
    with open(log / (name + '-launchd.out.log'), 'ab') as stdout, \
            open(log / (name + '-launchd.err.log'), 'ab') as stderr:
        # close_fds prevents servers inheriting the recovery lock.
        proc = subprocess.Popen(args, cwd=str(cwd), env=env, stdin=subprocess.DEVNULL,
                                stdout=stdout, stderr=stderr, start_new_session=True,
                                close_fds=True)
    return proc.pid


def api_ready():
    try:
        with urlopen('http://127.0.0.1:7070/api/sysParameter/defaultLogin', timeout=2) as r:
            data = json.load(r)
            return r.status == 200 and isinstance(data, dict) and data.get('code') == 0
    except (OSError, ValueError):
        return False


def start():
    with exclusive_lock(SERVICE / 'app-start.flock') as acquired:
        if not acquired:
            print('已有启动任务执行中，请稍后打开固定入口。')
            return False
        for _ in range(60):
            if listening(3307) and listening(6379):
                break
            time.sleep(2)
        else:
            raise RuntimeError('数据库或缓存尚未就绪；未启动应用。')
        started = {}
        if not listening(8100):
            started['backend'] = spawn([
                JAVA, '-jar', str(PROJECT / 'core/core-backend/target/CoreApplication.jar'),
                '--spring.profiles.active=standalone',
                '--spring.config.additional-location=file:' + str(SERVICE / 'config/application.yml'),
                '--server.address=127.0.0.1'
            ], PROJECT, 'backend')
        if not listening(7070):
            frontend = PROJECT / 'core/core-frontend'
            node = frontend / 'node/node'
            env = dict(os.environ)
            env['NODE_OPTIONS'] = '--max_old_space_size=8192'
            env['PATH'] = str(node.parent) + ':/usr/bin:/bin:/usr/sbin:/sbin'
            started['frontend'] = spawn([
                str(node), str(frontend / 'node_modules/vite/bin/vite.js'),
                '--mode', 'dev', '--host', '127.0.0.1', '--port', '7070', '--strictPort'
            ], frontend, 'frontend', env)
        if started:
            (SERVICE / 'app-last-start.json').write_text(json.dumps({
                'at_epoch': time.time(), 'started': started
            }) + '\n')
        for _ in range(60):
            if api_ready():
                print('DataEase 开发入口：' + ENTRY)
                return True
            time.sleep(2)
        raise RuntimeError('应用尚未就绪；请查看 ~/opt/dataease3.0/logs/ 下的前后端日志。')


def ensure():
    # The background job only touches ~/opt; Documents is accessed by Terminal.
    if (SERVICE / 'autostart.paused').exists():
        return
    with exclusive_lock(SERVICE / 'app-ensure.flock') as acquired:
        if not acquired or not (listening(3307) and listening(6379)):
            return
        if listening(7070) and listening(8100):
            return
        stamp = SERVICE / 'app-last-recovery-at'
        try:
            previous = float(stamp.read_text().strip())
        except (OSError, ValueError):
            previous = 0
        now = time.time()
        if now < previous:
            stamp.write_text(str(now) + '\n')
            return
        if now - previous < 120:
            return
        stamp.write_text(str(now) + '\n')
        with open(SERVICE / 'logs/autostart.log', 'a') as log:
            log.write(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()) +
                      ' 检测到应用端口缺失，调用既有 Terminal 启动入口。\n')
        subprocess.run(['/usr/bin/open', '-a', 'Terminal',
                        str(SERVICE / 'DataEase-Recover.terminal')], check=True)


def main():
    os.umask(0o077)
    if len(sys.argv) != 2 or sys.argv[1] not in ('start', 'ensure', 'open'):
        raise SystemExit('usage: dataease-service.py start|ensure|open')
    (SERVICE / 'logs').mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == 'ensure':
        ensure()
    else:
        ready = start()
        if sys.argv[1] == 'open' and ready:
            subprocess.run(['/usr/bin/open', ENTRY], check=True)


if __name__ == '__main__':
    try:
        main()
    except (OSError, RuntimeError, subprocess.CalledProcessError) as exc:
        print('启动失败：' + str(exc), file=sys.stderr)
        raise SystemExit(1)
