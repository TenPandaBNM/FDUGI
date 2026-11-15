#!/usr/bin/env bash
# Launches the FDUGI desktop app (Electron shell for YouTube TV).
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [[ ! -x node_modules/.bin/electron ]]; then
  npm ci
fi

exec npm start
