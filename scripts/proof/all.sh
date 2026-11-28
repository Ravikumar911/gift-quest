#!/usr/bin/env bash
# Regenerates docs/screenshots from a local build, a fake Blob store and
# synthetic clips. Needs ffmpeg and Chrome (set CHROME_PATH if it isn't at the
# macOS default). Never point it at a real deployment.
# usage: scripts/proof/all.sh [outDir]
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="${1:-docs/screenshots}"
TMP="$(mktemp -d)"
PIDS=()
cleanup() { kill "${PIDS[@]}" 2>/dev/null || true; rm -rf "$TMP"; }
trap cleanup EXIT

export CHROME_PATH="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
export MQ_PASSCODE="proof-passcode"
export MQ_COOKIE_SECRET="$(openssl rand -base64 48)"
export MQ_REVIEW_TOKEN="$(openssl rand -hex 24)"
export BLOB_READ_WRITE_TOKEN="vercel_blob_rw_fakestore_$(openssl rand -hex 16)"
export VERCEL_BLOB_API_URL=http://localhost:3999 NEXT_PUBLIC_VERCEL_BLOB_API_URL=http://localhost:3999
FAKE=http://localhost:3999

clip() { ffmpeg -loglevel error -y -f lavfi -i "testsrc2=size=$2:rate=30" -f lavfi -i "sine=frequency=440" -t "$3" -c:v libx264 -pix_fmt yuv420p -b:v "$4" -c:a aac -shortest "$TMP/$1"; }
clip unboxing-day.mp4 1080x1920 15 2M
clip mic-magic-take2.mp4 1080x1920 40 2M
clip walk-and-talk-4k.mp4 2160x3840 20 16M
echo "these are notes, not a video" > "$TMP/notes.txt"

npm run build >/dev/null
serve() { MQ_DEV_NOW="$2" npx next start -p "$1" >"$TMP/next-$1.log" 2>&1 & PIDS+=($!); }
serve 3100 2026-11-26T09:00:00Z   # before the first quest
serve 3101 2026-12-02T09:00:00Z   # day 2: three quests open
serve 3102 2026-12-03T08:00:00Z   # day 3: first boss
serve 3110 2026-12-10T09:00:00Z   # day 10: final boss
for p in 3100 3101 3102 3110; do until curl -s -o /dev/null "http://localhost:$p"; do sleep 0.5; done; done

# Each proof starts from an empty store, except step3, which reviews the clips step2 uploaded.
fresh_store() {
  [ -n "${BLOB_PID:-}" ] && kill "$BLOB_PID" 2>/dev/null && wait "$BLOB_PID" 2>/dev/null || true
  export FAKE_BLOB_DIR="$TMP/blob-$1"
  node scripts/fake-blob.mjs >"$TMP/blob-$1.log" 2>&1 & BLOB_PID=$!; PIDS+=($BLOB_PID)
  until curl -s -o /dev/null "$FAKE"; do sleep 0.2; done
}
N=http://localhost:3100 D2=http://localhost:3101 D3=http://localhost:3102 D10=http://localhost:3110

fresh_store step0;   node scripts/proof/step0.mjs "$N" "$D2" "$OUT/step0"
fresh_store step1;   node scripts/proof/step1.mjs "$D2" "$FAKE" "$OUT/step1" "$TMP/unboxing-day.mp4" "$TMP/walk-and-talk-4k.mp4"
fresh_store step2;   node scripts/proof/step2.mjs "$N" "$D3" "$D10" "$OUT/step2" "$TMP/unboxing-day.mp4"
node scripts/proof/step3.mjs "$D10" "$OUT/step3" "$TMP/unboxing-day.mp4"
fresh_store step4;   node scripts/proof/step4.mjs "$N" "$D3" "$OUT/step4" "$TMP/unboxing-day.mp4" "$TMP/mic-magic-take2.mp4" "$TMP/notes.txt"
fresh_store learn;   node scripts/proof/learn.mjs "$N" "$OUT/learn"
fresh_store academy; node scripts/proof/academy.mjs "$N" "$OUT/academy"
fresh_store one;     node scripts/proof/one-academy.mjs "$D3" "$OUT/one-academy"
echo "all proofs passed; screenshots in $OUT"
