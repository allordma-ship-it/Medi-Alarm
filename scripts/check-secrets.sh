#!/usr/bin/env bash
# Fails if committed files or the web bundle contain secrets.
# The Firebase web API key in firebase-applet-config.json is public by design and allowed.
set -euo pipefail
cd "$(dirname "$0")/.."
FIREBASE_KEY=$(grep -o '"apiKey": *"[^"]*"' firebase-applet-config.json | sed 's/.*"\(AIza[^"]*\)"/\1/' || true)
[ -n "$FIREBASE_KEY" ] || FIREBASE_KEY="__no_firebase_key__"
fail=0

tracked=$(git ls-files)
# 1) key / credential files must never be committed
if echo "$tracked" | grep -E '\.(keystore|jks|p12|pem)$|(^|/)\.env($|\.)' | grep -v '^\.env\.example$'; then
  echo "::error::Key or env file committed (see above)"; fail=1
fi
# 2) secrets inside committed text files
patterns='-----BEGIN [A-Z ]*PRIVATE KEY-----|AIza[0-9A-Za-z_-]{35}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,}|sk-[A-Za-z0-9]{32,}|xox[abprs]-[A-Za-z0-9-]{10,}'
hits=$(echo "$tracked" | grep -vE '\.(png|jpg|jpeg|ogg|jar|webp)$|package-lock\.json$' | xargs grep -nIE "$patterns" 2>/dev/null | grep -v "$FIREBASE_KEY" || true)
if [ -n "$hits" ]; then
  echo "$hits"; echo "::error::Possible secret in committed files (see above)"; fail=1
fi
# 3) the built web bundle (dist) must not contain a Gemini key or its variable name
if [ -d dist ]; then
  if grep -rlE 'GEMINI_API_KEY' dist; then echo "::error::GEMINI_API_KEY referenced in the web bundle"; fail=1; fi
  if grep -rhoE 'AIza[0-9A-Za-z_-]{35}' dist | grep -v "$FIREBASE_KEY" | grep -q .; then
    echo "::error::A Google API key other than the public Firebase key is in the web bundle"; fail=1
  fi
fi
[ $fail -eq 0 ] && echo "Secret scan: OK"
exit $fail
