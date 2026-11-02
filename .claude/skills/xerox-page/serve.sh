#!/usr/bin/env bash
# Rebuild and (re)start the PRODUCTION server on :3000 so compare-page numbers are trustworthy.
#
#   bash .claude/skills/xerox-page/serve.sh [path] [--no-build]
#
# - Kills whatever holds :3000 first (a stale next-server silently swallows `next start`).
# - Runs `bun run build` unless --no-build (content-only changes don't need a rebuild).
# - Starts `bun run start` in the background, logging to /tmp/xerox-serve.log.
# - Waits until `path` (default /en-US/) answers 200, then prints ONE line. On a build or
#   start failure it prints the relevant log lines and exits 1.
set -u

path="/en-US/"
build=1
for arg in "$@"; do
  case "$arg" in
    --no-build) build=0 ;;
    /*) path="$arg" ;;
    *) echo "usage: serve.sh [path] [--no-build]" >&2; exit 2 ;;
  esac
done

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$root" || exit 1

lsof -ti :3000 | xargs kill 2>/dev/null
sleep 1

if [[ $build -eq 1 ]]; then
  if ! out=$(bun run build 2>&1); then
    echo "BUILD FAILED"
    echo "$out" | grep -iE "error|failed|Type error|Module not found" -A3 | head -40
    exit 1
  fi
fi

nohup bun run start >/tmp/xerox-serve.log 2>&1 &
pid=$!

misses=0
for _ in $(seq 1 60); do
  code=$(curl -sL -o /dev/null -w "%{http_code}" "http://localhost:3000${path}" 2>/dev/null)
  [[ "$code" == "200" ]] && break
  # The server is up but the route doesn't exist (or isn't published): no point waiting.
  if [[ "$code" == "404" ]]; then misses=$((misses + 1)); [[ $misses -ge 3 ]] && break; fi
  kill -0 "$pid" 2>/dev/null || { echo "SERVER EXITED"; tail -15 /tmp/xerox-serve.log; exit 1; }
  sleep 1
done

if [[ "${code:-}" != "200" ]]; then
  echo "NOT READY: http://localhost:3000${path} -> ${code:-no response}"
  tail -15 /tmp/xerox-serve.log
  exit 1
fi

if ! grep -q "next start" /tmp/xerox-serve.log; then
  echo "WARNING: log does not show \`next start\`; this may not be a production server"
fi
echo "serving http://localhost:3000${path} (pid $pid, build $([[ $build -eq 1 ]] && echo fresh || echo reused), log /tmp/xerox-serve.log)"
