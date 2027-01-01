#!/bin/bash
# Publishes the site as committed at a revision (default HEAD) to the staging server, where Caddy serves it at
# rcia.app. It sends only the paths in deploy/site-files, as a tar the server's rcia-receive unpacks.
#   DEPLOY_HOST              the server's address
#   DEPLOY_KEY_FILE          the rcia deploy key (private); the server runs only rcia-receive for it
#   DEPLOY_KNOWN_HOSTS_FILE  the server's host key, so a server answering with another key is refused
set -euo pipefail
cd "$(dirname "$0")/.."

rev=${1:-HEAD}
: "${DEPLOY_HOST:?Set DEPLOY_HOST}" "${DEPLOY_KEY_FILE:?Set DEPLOY_KEY_FILE}" "${DEPLOY_KNOWN_HOSTS_FILE:?Set DEPLOY_KNOWN_HOSTS_FILE}"
files=$(grep -v -e '^#' -e '^$' deploy/site-files)

# shellcheck disable=SC2086 # one path per word: deploy/site-files holds no spaces
git archive --format=tar "$rev" $files |
  ssh -F none -T -i "$DEPLOY_KEY_FILE" -o IdentitiesOnly=yes -o BatchMode=yes \
    -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=\"$DEPLOY_KNOWN_HOSTS_FILE\"" \
    "rcia-deploy@$DEPLOY_HOST"
