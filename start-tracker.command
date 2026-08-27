#!/bin/zsh

set -e

script_dir="${0:A:h}"
cd "$script_dir"

if [[ ! -d node_modules ]]; then
  npm install
fi

memory_pid=""
server_pid=""

cleanup() {
  [[ -n "$server_pid" ]] && kill "$server_pid" 2>/dev/null || true
  [[ -n "$memory_pid" ]] && kill "$memory_pid" 2>/dev/null || true
}

trap cleanup EXIT INT TERM

node local-progress-server.mjs &
memory_pid=$!

for attempt in {1..40}; do
  if curl -fsS http://localhost:4174/progress >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

if ! curl -fsS http://localhost:4174/progress >/dev/null 2>&1; then
  print "Local progress storage did not start."
  exit 1
fi

npm run dev -- --host localhost --port 4173 &
server_pid=$!

for attempt in {1..60}; do
  if curl -fsS http://localhost:4173 >/dev/null 2>&1; then
    open http://localhost:4173
    wait "$server_pid"
    exit $?
  fi
  sleep 0.5
done

print "The tracker did not start. Run npm run dev in this folder to see the error."
exit 1
