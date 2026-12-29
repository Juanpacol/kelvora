#!/bin/sh
# Starts the API with sample data on port 3000 and the web app on port 5173,
# and stops both together. It never uses AWS.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)

cd "$root/app/web"
[ -d node_modules ] || npm ci
cargo build --manifest-path "$root/app/backend/Cargo.toml" -p kelvora-api --bin kelvora-api

KELVORA_FAKES=1 "$root/app/backend/target/debug/kelvora-api" &
api=$!
# The web app calls /api, and Vite sends those calls to the API.
VITE_API_URL=/api node_modules/.bin/vite &
web=$!

trap 'kill $api $web 2>/dev/null || true' EXIT
trap 'exit 130' INT TERM
# If one of the two stops, stop the other one too.
while kill -0 $api 2>/dev/null && kill -0 $web 2>/dev/null; do sleep 1; done
