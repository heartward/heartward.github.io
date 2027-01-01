#!/bin/bash
# Tests deploy/rcia-receive, the only thing the deploy key may run on the staging server (the ask: deploy the app to
# the server on every merge to main). Needs GNU tools, as on the server: run it on Linux, such as in CI.
set -uo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
receive="$repo/deploy/rcia-receive"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export RCIA_ROOT="$work/srv"
failures=0

check() { # check <what> <command...>
  local what=$1; shift
  if "$@"; then echo "ok   $what"; else echo "FAIL $what"; failures=$((failures + 1)); fi
}
site_tar() { # the real site, as scripts/deploy.sh sends it
  # shellcheck disable=SC2046 # one path per word
  tar -c -f - -C "$repo" $(grep -v -e '^#' -e '^$' "$repo/deploy/site-files")
}
send_folder() { tar -c -f - -C "$1" . | "$receive" 2>/dev/null; }
send_text() { printf 'not a tar' | "$receive" 2>/dev/null; }
refused() { ! "$@"; }
served() { readlink "$RCIA_ROOT/current"; }
releases() { find "$RCIA_ROOT/releases" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' '; }

out=$(site_tar | "$receive")
first=$(served)
check 'publishes the site and points current at it' test "$out" = "Published $(basename "$first")"
check 'the published copy is the site byte for byte' cmp -s "$repo/sw.js" "$RCIA_ROOT/current/sw.js"
check 'the published copy has the content files' test -f "$RCIA_ROOT/current/content/en/sessions.json"

mkdir -p "$work/no-sw" && cp "$repo/index.html" "$work/no-sw/"
check 'refuses an upload without sw.js' refused send_folder "$work/no-sw"
check 'keeps serving the last good copy after a refusal' test "$(served)" = "$first"
check 'leaves no folder behind for a refused upload' test "$(releases)" = 1

mkdir -p "$work/link" && cp "$repo/index.html" "$repo/sw.js" "$work/link/" && ln -s /etc/passwd "$work/link/passwd"
check 'refuses an upload holding a symbolic link' refused send_folder "$work/link"
check 'refuses what is not a tar' refused send_text
check 'still serves the first copy' test "$(served)" = "$first"

for _ in 1 2 3 4; do last=$(site_tar | "$receive"); done
check 'serves the newest of several quick uploads' test "$last" = "Published $(basename "$(served)")"
check 'keeps only the newest three copies' test "$(releases)" = 3
check 'drops the oldest copy' test ! -e "$first"

if [ "$failures" -gt 0 ]; then echo "$failures failed"; exit 1; fi
echo 'all passed'
