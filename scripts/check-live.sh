#!/bin/bash
# Checks that the site answers publicly and serves a revision (default HEAD): the page itself with no redirect
# (a sign-in in front of it would redirect), a valid certificate (curl refuses any other), the same bytes as the
# commit for the files that make up the app, and www sent on to the bare name.
#   scripts/check-live.sh [url] [revision]
set -euo pipefail
cd "$(dirname "$0")/.."

url=${1:-https://rcia.app}
rev=${2:-HEAD}
fail=0

code=$(curl -sS -o /dev/null --max-redirs 0 -w '%{http_code} %{redirect_url}' "$url/" || true)
if [ "$code" = '200 ' ]; then echo "ok   $url/ answers 200"; else echo "FAIL $url/ answered $code"; fail=1; fi

for f in index.html sw.js js/main.js content/en/sessions.json; do
  want=$(git show "$rev:$f" | shasum -a 256 | cut -d' ' -f1)
  got=$({ curl -sS --fail --compressed "$url/$f" || true; } | shasum -a 256 | cut -d' ' -f1)
  if [ "$want" = "$got" ]; then echo "ok   $f matches $rev"; else echo "FAIL $f differs from $rev"; fail=1; fi
done

www="${url%%://*}://www.${url#*://}"
got=$(curl -sS -o /dev/null --max-redirs 0 -w '%{http_code} %{redirect_url}' "$www/" || true)
if [ "$got" = "301 $url/" ]; then echo "ok   $www/ sends visitors to $url/"; else echo "FAIL $www/ answered $got"; fail=1; fi

exit "$fail"
