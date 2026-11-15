#!/usr/bin/env bash
# Confirms YouTube TV answers the smart-TV user agent used by the launcher.
set -euo pipefail

user_agent="Mozilla/5.0 (WebOS; SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.5283.0 Safari/537.36"
body="$(mktemp)"
trap 'rm -f "$body"' EXIT

code="$(curl -fsS -o "$body" -w '%{http_code}' -A "$user_agent" 'https://www.youtube.com/tv')"
test "$code" = "200"
grep -q 'ytcfg' "$body"
echo "YouTube TV responded HTTP ${code}"
