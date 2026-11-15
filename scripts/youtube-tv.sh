#!/usr/bin/env bash
# Opens YouTube TV the same way as marticliment/Youtube-TV-Client (MIT, Martí Climent):
# a fullscreen browser pointed at https://www.youtube.com/tv with a smart-TV user agent.
# Unofficial. Not affiliated with Google.
set -euo pipefail

user_agent="Mozilla/5.0 (WebOS; SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.5283.0 Safari/537.36"
url="https://www.youtube.com/tv#/"

chrome="$(command -v google-chrome || command -v google-chrome-stable || true)"
if [[ -z "$chrome" ]]; then
  echo "google-chrome is not installed" >&2
  exit 1
fi

profile="${XDG_CACHE_HOME:-$HOME/.cache}/fdugi-youtube-tv"
mkdir -p "$profile"

exec "$chrome" \
  --user-agent="$user_agent" \
  --app="$url" \
  --user-data-dir="$profile" \
  --no-first-run \
  --no-default-browser-check \
  --disable-sync \
  --start-fullscreen \
  --autoplay-policy=no-user-gesture-required
