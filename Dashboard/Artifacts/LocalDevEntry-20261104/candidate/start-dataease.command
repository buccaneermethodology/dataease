#!/bin/zsh
set -eu
umask 077

PROJECT_ROOT=/Users/xiaomei/Documents/projects/dataease
SERVICE_ROOT=/Users/xiaomei/opt/dataease3.0
LOG_DIR="$SERVICE_ROOT/logs"
JAVA_BIN=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java
NODE_BIN="$PROJECT_ROOT/core/core-frontend/node/node"
LOCK_DIR="$SERVICE_ROOT/app-start.lock"
mkdir -p "$LOG_DIR"

# Terminal supplies the existing macOS Documents access. LaunchAgent only bridges here.
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  LOCK_PID=$(cat "$LOCK_DIR/pid" 2>/dev/null || true)
  if [[ -z "$LOCK_PID" ]] || kill -0 "$LOCK_PID" 2>/dev/null; then
    echo '已有启动任务执行中。'
    exit 0
  fi
  rm -f "$LOCK_DIR/pid"
  rmdir "$LOCK_DIR" 2>/dev/null || exit 0
  mkdir "$LOCK_DIR" 2>/dev/null || exit 0
fi
echo $$ > "$LOCK_DIR/pid"
trap 'rm -f "$LOCK_DIR/pid"; rmdir "$LOCK_DIR" 2>/dev/null || true' EXIT

port_open() {
  /usr/sbin/lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}
for attempt in {1..60}; do
  if /usr/bin/nc -z 127.0.0.1 3307 && /usr/bin/nc -z 127.0.0.1 6379; then break; fi
  /bin/sleep 2
done
if ! /usr/bin/nc -z 127.0.0.1 3307 || ! /usr/bin/nc -z 127.0.0.1 6379; then
  echo '数据库或缓存尚未就绪，未启动应用。请查看 MySQL/Redis 的登录服务日志。'
  exit 1
fi

if ! port_open 8100; then
  [[ -x "$JAVA_BIN" && -f "$PROJECT_ROOT/core/core-backend/target/CoreApplication.jar" ]] || exit 1
  (
    cd "$PROJECT_ROOT"
    nohup "$JAVA_BIN" -jar "$PROJECT_ROOT/core/core-backend/target/CoreApplication.jar" \
      --spring.profiles.active=standalone \
      --spring.config.additional-location=file:/Users/xiaomei/opt/dataease3.0/config/application.yml \
      --server.address=127.0.0.1 </dev/null >>"$LOG_DIR/backend-launchd.out.log" 2>>"$LOG_DIR/backend-launchd.err.log" &
  )
fi

if ! port_open 7070; then
  [[ -x "$NODE_BIN" && -f "$PROJECT_ROOT/core/core-frontend/node_modules/vite/bin/vite.js" ]] || exit 1
  (
    cd "$PROJECT_ROOT/core/core-frontend"
    nohup env NODE_OPTIONS=--max_old_space_size=8192 "$NODE_BIN" \
      "$PROJECT_ROOT/core/core-frontend/node_modules/vite/bin/vite.js" \
      --mode dev --host 127.0.0.1 --port 7070 --strictPort \
      </dev/null >>"$LOG_DIR/frontend-launchd.out.log" 2>>"$LOG_DIR/frontend-launchd.err.log" &
  )
fi

for attempt in {1..60}; do
  if /usr/bin/curl -fsS --max-time 2 http://127.0.0.1:7070/ >/dev/null 2>&1 && \
     /usr/bin/curl -fsS --max-time 2 http://127.0.0.1:7070/api/sysParameter/defaultLogin >/dev/null 2>&1; then
    echo 'DataEase 开发入口：http://127.0.0.1:7070/#/workbranch/index'
    exit 0
  fi
  /bin/sleep 2
done
echo '应用尚未就绪，请查看 ~/opt/dataease3.0/logs/ 下前后端日志。'
exit 1
