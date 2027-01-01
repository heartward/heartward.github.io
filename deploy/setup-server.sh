#!/bin/bash
# Sets up rcia.app on the staging server: the deploy user with its forced-command key, /srv/rcia, and the Caddy site.
# Run it as root from a folder that also holds rcia-receive and rcia.app.caddy:
#   ./setup-server.sh 'ssh-ed25519 AAAA... rcia-deploy'
# Running it again is safe. It writes only the paths named below, and reloads Caddy only after the whole
# configuration validates, so the server's other sites keep running whatever happens here.
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
key=${1:?Give the deploy public key: one ssh-ed25519 line}
case $key in
  ssh-ed25519\ *) ;;
  *) echo 'The deploy key must be one ssh-ed25519 public key' >&2; exit 1 ;;
esac
if [ "$(printf '%s\n' "$key" | wc -l)" -ne 1 ]; then
  echo 'The deploy key must be one line' >&2
  exit 1
fi

user=rcia-deploy
home=/var/lib/rcia-deploy
site=/etc/caddy/sites/rcia.app.caddy

# A shell is needed: sshd runs the forced command through it. The account has no password.
id -u "$user" >/dev/null 2>&1 || useradd --system --home-dir "$home" --create-home --shell /bin/sh "$user"
install -o root -g root -m 0755 "$here/rcia-receive" /usr/local/bin/rcia-receive
install -d -o "$user" -g "$user" -m 0755 /srv/rcia
install -d -o "$user" -g "$user" -m 0700 "$home/.ssh"
printf 'restrict,command="/usr/local/bin/rcia-receive" %s\n' "$key" > "$home/.ssh/authorized_keys.new"
chown "$user:$user" "$home/.ssh/authorized_keys.new"
chmod 0600 "$home/.ssh/authorized_keys.new"
mv -f "$home/.ssh/authorized_keys.new" "$home/.ssh/authorized_keys"

backup=
if [ -f "$site" ]; then
  backup=$(mktemp)
  cp -p "$site" "$backup"
fi
install -o root -g root -m 0644 "$here/rcia.app.caddy" "$site"
if ! out=$(caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1); then
  if [ -n "$backup" ]; then mv -f "$backup" "$site"; else rm -f "$site"; fi
  printf '%s\n' "$out" | tail -n 5 >&2
  echo 'Caddy rejected the configuration, so the previous site file is back and Caddy was not reloaded' >&2
  exit 1
fi
if [ -n "$backup" ]; then rm -f "$backup"; fi
systemctl reload caddy
echo 'rcia.app is set up'
