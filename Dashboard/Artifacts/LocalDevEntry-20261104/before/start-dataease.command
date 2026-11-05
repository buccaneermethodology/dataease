#!/bin/zsh
set -u
ROOT=/Users/xiaomei/Documents/projects/dataease
LOG=/Users/xiaomei/opt/dataease3.0/logs
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
NODE=/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node/node
mkdir -p "$LOG"
# Wait until the login agents have brought up the database and cache.
for attempt in {1..90}; do
  if /usr/bin/nc -z 127.0.0.1 3307 && /usr/bin/nc -z 127.0.0.1 6379; then break; fi
  /bin/sleep 2
done
if ! /usr/bin/nc -z 127.0.0.1 3307 || ! /usr/bin/nc -z 127.0.0.1 6379; then
  echo "$(/bin/date): MySQL or Redis did not become ready; see service logs." >> "$LOG/autostart.log"
  exit 1
fi
if ! /usr/sbin/lsof -nP -iTCP:8100 -sTCP:LISTEN >/dev/null 2>&1; then
  (cd "$ROOT" && nohup "$JAVA_HOME/bin/java" -jar "$ROOT/core/core-backend/target/CoreApplication.jar" --spring.profiles.active=standalone --spring.config.additional-location=file:/Users/xiaomei/opt/dataease3.0/config/application.yml --server.address=127.0.0.1 </dev/null >>"$LOG/backend-launchd.out.log" 2>>"$LOG/backend-launchd.err.log" &)
fi
if ! /usr/sbin/lsof -nP -iTCP:7070 -sTCP:LISTEN >/dev/null 2>&1; then
  (cd "$ROOT/core/core-frontend" && nohup env PATH="$(dirname "$NODE"):/usr/bin:/bin:/usr/sbin:/sbin" NODE_OPTIONS=--max_old_space_size=8192 "$NODE" "$ROOT/core/core-frontend/node/node_modules/npm/bin/npm-cli.js" run dev -- --host 127.0.0.1 --port 7070 </dev/null >>"$LOG/frontend-launchd.out.log" 2>>"$LOG/frontend-launchd.err.log" &)
fi
exit 0
