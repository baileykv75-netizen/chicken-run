#!/usr/bin/env bash
# Run from any working directory with Playwright Chromium installed.
# CHROMIUM_PATH can point at a preinstalled Chromium executable.
set -euo pipefail
cd "$(dirname "$0")/.."
port="${PORT:-8765}"
scratch="$(mktemp -d)"
server=""
cleanup() {
  if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
if ! python3 - "$port" <<'PY'
import socket,sys
with socket.socket() as probe:
    probe.bind(('127.0.0.1', int(sys.argv[1])))
PY
then
  printf 'Port %s is in use. Re-run with PORT set to an unused port.\n' "$port" >&2
  exit 1
fi
python3 -m http.server "$port" --bind 127.0.0.1 >"$scratch/server.log" 2>&1 &
server=$!
export GAME_URL="http://127.0.0.1:$port/"
python3 - <<'PY'
import os,time,urllib.request
for _ in range(30):
    try:
        with urllib.request.urlopen(os.environ['GAME_URL'], timeout=1) as response:
            if response.status==200: break
    except OSError:
        time.sleep(.1)
else:
    raise SystemExit('Local test server failed to start.')
PY
for test in tests/*.test.js tests/*.test.cjs; do node "$test"; done
for test in browser-start-smoke phase6-release phase7-loadouts phase7-capture phase7-final-escort phase8-expedition phase8-field-map phase8-fox-brute phase8-gear-field phase8-render phase8-skills phase8-layout phase8-light-render; do
  node "tests/$test.cjs"
done
python3 scripts/build-offline.py "$scratch/chicken-run-offline.html"
node tests/homecoming72-draft.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-refit-window.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-cold-window.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-finale.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-direct-siege.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-entry-bearing.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-tactic.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-route.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-route-capture-receipt.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-hammer-feel.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-region-ink.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-rescue-call.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-rescue-postcard.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-roadblock.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-squad.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-ledger.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-replay.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-replay-baseline.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-badges.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-natural-loss.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-first-practice.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-compact-first-view.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-compact-coop.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-landscape-rail.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-coop-readiness.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-coop-refit-tip.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-home-audio.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-audio-lifecycle.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-music-bed.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-spear-flight.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-shot-foley.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-gun-pose.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-cold-pose.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-strides.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-camera.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-hud-ink.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-auto-effects.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-adaptive-smoothing.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-yard-life.cjs "$scratch/chicken-run-offline.html"
node tests/homecoming72-yard-ground.cjs "$scratch/chicken-run-offline.html"
for test in phase7-offline phase8-portable phase8-playable phase9-pressure phase8-mobile-trip phase15-touch-rotate phase20-route-trail phase20-trail-supply phase20-route-cues phase20-woodland-window phase20-impact-signature phase20-impact-contours phase20-ironmask phase20-mask-cross phase20-counterpack phase20-ford-signal phase20-anchor-rifle phase20-hot-effects phase20-light-fx phase20-contact-pose phase20-chick-defense phase20-cross-hammer phase20-angle-spear phase20-guard-sword phase20-recoil-shotgun phase15-hammer-limit-preview phase8-map-seeds phase8-shop phase8-corners phase10-squad phase10-route-rewards phase10-weapon-fork phase10-patrol phase10-new-gear phase11-techniques phase11-escort-feedback phase13-bramble-line phase13-warning-point phase13-follow-log phase13-escort-priorities phase13-escort-ledger phase13-forest-scout phase13-particle-atlas phase13-field-tread phase13-squad-signal phase13-rescue-identity phase13-escort-audio phase13-build-records phase13-codex-storage phase13-draft-layout phase13-hammer-tell phase13-hook-spacing phase13-gravity-control phase13-time-buffer phase13-pack-budget phase13-coop-aid phase13-debrief-art phase13-reserve-kit phase13-frost-target phase13-forest-care phase13-event-anchor phase13-team-opening phase13-ring-preview phase13-spear-preview phase13-cold-sight phase13-dash-cue phase13-native-space phase14-cover-pistol phase14-cover-pistol-hud phase14-pursuit-cues phase14-terrain-shot phase14-banner-credit phase14-salvager-credit phase14-local-day phase14-retarget-alloc phase14-grenade-priority phase14-radar-bearing phase14-escort-alloc phase14-field-audio phase14-gravity-grenade phase14-director-alloc phase14-dog-terrain phase14-wounded-escort phase14-wound-readability phase14-brucie-rescue-pivot phase14-rally-readability phase15-reload-listen phase15-ford-brace phase15-build-comparison phase15-charge-reach phase15-hook-feedback phase15-flock-debrief phase15-scythe-return-audio phase15-tactical-coaching phase15-capture-ledger-perf phase15-field-guide-builds; do
  node "tests/$test.cjs" "$scratch/chicken-run-offline.html"
done
if [ "${RUN_MATRIX:-0}" = 1 ]; then
  node tests/phase7-controlled-trips.cjs "$scratch/chicken-run-offline.html"
  node tests/phase7-expedition-pilot.cjs "$scratch/chicken-run-offline.html" --matrix
  node tests/phase7-expedition-pilot.cjs "$scratch/chicken-run-offline.html" --kits
fi
