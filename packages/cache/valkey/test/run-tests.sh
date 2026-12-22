#!/bin/bash
# The unit suites. With VALKEY_BIN set (a `valkey-server` 8.1 or later) or `valkey-server` on PATH, a throwaway Valkey
# is started with two users, each locked to its own database, as a host that gives every stage its own database runs
# it; VALKEY_PORT and VALKEY_ADMIN_PASSWORD are set for the real suites. Without one those suites skip.
set -u
cd "$(dirname "$0")"

BIN="${VALKEY_BIN:-$(command -v valkey-server || true)}"
PID=""
DATA=""
cleanup() {
  if [ -n "$PID" ]; then kill "$PID" 2>/dev/null; wait "$PID" 2>/dev/null; fi
  if [ -n "$DATA" ]; then rm -rf "$DATA"; fi
}
trap cleanup EXIT

if [ -z "${VALKEY_PORT:-}" ] && [ -n "$BIN" ] && "$BIN" --version >/dev/null 2>&1; then
  DATA="$(mktemp -d)"
  PORT="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1]); s.close()')"
  cat > "$DATA/users.acl" <<ACL
user default off resetkeys resetchannels -@all
user admin on >admin-pw ~* &* +@all alldbs
user stage-one on >one-pw ~* resetchannels +@all -@dangerous resetdbs db=1
user stage-two on >two-pw ~* resetchannels +@all -@dangerous resetdbs db=2
ACL
  cat > "$DATA/valkey.conf" <<CONF
bind 127.0.0.1
port $PORT
dir $DATA
aclfile $DATA/users.acl
databases 16
save ""
appendonly no
CONF
  "$BIN" "$DATA/valkey.conf" >"$DATA/valkey.log" 2>&1 &
  PID=$!
  for _ in $(seq 1 80); do
    (exec 3<>/dev/tcp/127.0.0.1/$PORT) 2>/dev/null && break
    sleep 0.1
  done
  export VALKEY_PORT="$PORT"
  export VALKEY_ADMIN_PASSWORD="admin-pw"
else
  echo "no valkey-server (set VALKEY_BIN): the real-server suites will skip"
fi

bun test --timeout 60000 unit
