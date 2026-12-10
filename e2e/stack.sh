#!/usr/bin/env bash
# Starts the full local stack for Playwright, in dependency order.
#
# `npm run dev` starts everything concurrently, which races Wrangler's
# local service-binding discovery: Pages Functions must find the rooms
# worker in Wrangler's registry (~/.config/.wrangler/registry), and entries
# left behind by abruptly killed sessions point at dead inspector ports,
# making binding lookups fail with "Network connection lost". Clearing
# stale entries and starting rooms -> pages -> vite makes this stable.
#
# Child output goes to log files, not stdout: background jobs inheriting
# Playwright's stdout pipe would keep it open after this script exits.
set -euo pipefail

mkdir -p .wrangler/e2e-logs

wait_for() {
  local url="$1"
  for _ in $(seq 1 90); do
    if curl -s -m 3 -o /dev/null "$url"; then
      return 0
    fi
    sleep 1
  done
  echo "Timed out waiting for $url" >&2
  exit 1
}

rm -f "${XDG_CONFIG_HOME:-$HOME/.config}/wrangler/registry/porker-rooms" \
  "${XDG_CONFIG_HOME:-$HOME/.config}/wrangler/registry/porkr"
# E2E rooms are throwaway; start from fresh Durable Object state so a
# previous run's persisted metadata cannot point at a dead instance.
rm -rf .wrangler/rooms .wrangler/pages

npm run build > .wrangler/e2e-logs/build.log 2>&1

npx wrangler dev -c worker/wrangler.toml --port 8787 --persist-to .wrangler/rooms > .wrangler/e2e-logs/rooms.log 2>&1 &
wait_for http://localhost:8787/

npx wrangler pages dev dist --port 8788 --do ROOMS=Room@porker-rooms --persist-to .wrangler/pages > .wrangler/e2e-logs/pages.log 2>&1 &
wait_for http://localhost:8788/

# The Pages -> rooms binding can take a while to establish its transport
# after both processes are up (early requests fail 502 with "Network
# connection lost"). Probe the real create path until it succeeds; this
# also proves the Durable Object is reachable before any test runs.
for _ in $(seq 1 120); do
  code=$(curl -s -m 3 -o /dev/null -w '%{http_code}' -X POST http://localhost:8788/api/rooms \
    -H 'Content-Type: application/json' -d '{}' || true)
  if [ "$code" = "201" ]; then
    break
  fi
  sleep 1
done

npm run dev:web > .wrangler/e2e-logs/vite.log 2>&1 &
wait_for http://localhost:5173/

wait
