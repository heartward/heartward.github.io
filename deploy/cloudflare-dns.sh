#!/bin/bash
# Points rcia.app and www.rcia.app at the staging server in Cloudflare DNS, changing no other record.
# DNS only (not proxied): Caddy on the server gets the certificates and answers the ACME checks itself.
#   CLOUDFLARE_API_TOKEN=... deploy/cloudflare-dns.sh <server IPv4> <server IPv6>
# Running it again is safe: a record that already says the right thing is left as it is.
set -euo pipefail

zone_name=rcia.app
ipv4=${1:?Give the server IPv4 address}
ipv6=${2:?Give the server IPv6 address}
: "${CLOUDFLARE_API_TOKEN:?Set CLOUDFLARE_API_TOKEN}"
api=https://api.cloudflare.com/client/v4

# The token reaches curl on stdin, never on its command line, where other programs on the computer could read it.
cf() {
  local method=$1 path=$2 body=${3:-}
  printf 'header = "Authorization: Bearer %s"\n' "$CLOUDFLARE_API_TOKEN" |
    curl -sS --config - -X "$method" -H 'Content-Type: application/json' ${body:+--data "$body"} "$api$path"
}

zone=$(cf GET "/zones?name=$zone_name" | jq -r 'if .success then (.result[0].id // empty) else empty end')
if [ -z "$zone" ]; then
  echo "The token cannot see the $zone_name zone" >&2
  exit 1
fi

# put <type> <name> <content>: create the record, or correct the one record of that type and name.
put() {
  local type=$1 name=$2 content=$3 found id body
  found=$(cf GET "/zones/$zone/dns_records?type=$type&name=$name")
  if [ "$(jq '.result | length' <<<"$found")" -gt 1 ]; then
    echo "$name has more than one $type record; left as it is" >&2
    return 1
  fi
  body=$(jq -nc --arg t "$type" --arg n "$name" --arg c "$content" '{type: $t, name: $n, content: $c, proxied: false, ttl: 1}')
  id=$(jq -r '.result[0].id // empty' <<<"$found")
  if [ -z "$id" ]; then
    cf POST "/zones/$zone/dns_records" "$body" | jq -e '.success' >/dev/null
    echo "created $type $name $content"
  elif [ "$(jq -r '.result[0] | "\(.content) \(.proxied)"' <<<"$found")" = "$content false" ]; then
    echo "kept    $type $name $content"
  else
    cf PUT "/zones/$zone/dns_records/$id" "$body" | jq -e '.success' >/dev/null
    echo "updated $type $name $content"
  fi
}

put A "$zone_name" "$ipv4"
put AAAA "$zone_name" "$ipv6"
put CNAME "www.$zone_name" "$zone_name"
