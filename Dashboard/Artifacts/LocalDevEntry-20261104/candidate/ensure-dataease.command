#!/bin/zsh
set -eu
umask 077

SERVICE_ROOT=/Users/xiaomei/opt/dataease3.0
LOG_DIR="$SERVICE_ROOT/logs"
ATTEMPT_FILE="$SERVICE_ROOT/app-last-recovery-at"
PAUSE_FILE="$SERVICE_ROOT/autostart.paused"
[[ ! -e "$PAUSE_FILE" ]] || exit 0
mkdir -p "$LOG_DIR"

# Do not read Documents or the credential configuration from the background agent.
# Database/cache already have their own launchd KeepAlive jobs.
for service_port in 3307 6379; do
  /usr/bin/nc -z 127.0.0.1 "$service_port" || exit 0
done
if /usr/sbin/lsof -nP -iTCP:7070 -sTCP:LISTEN >/dev/null 2>&1 && \
   /usr/sbin/lsof -nP -iTCP:8100 -sTCP:LISTEN >/dev/null 2>&1; then
  exit 0
fi

CURRENT_EPOCH=$(/bin/date +%s)
LAST_EPOCH=0
if [[ -f "$ATTEMPT_FILE" ]]; then
  SAVED_EPOCH=$(cat "$ATTEMPT_FILE")
  [[ "$SAVED_EPOCH" != *[^0-9]* && -n "$SAVED_EPOCH" ]] && LAST_EPOCH="$SAVED_EPOCH"
fi
# Limit Terminal bridges when a configuration or dependency is broken.
if (( CURRENT_EPOCH >= LAST_EPOCH && CURRENT_EPOCH - LAST_EPOCH < 120 )); then exit 0; fi
echo "$CURRENT_EPOCH" > "$ATTEMPT_FILE"
echo "$(/bin/date -u +%FT%TZ) 检测到应用端口缺失，调用既有 Terminal 启动入口。" >> "$LOG_DIR/autostart.log"
/usr/bin/open -a Terminal "$SERVICE_ROOT/start-dataease.command"
