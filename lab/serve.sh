#!/bin/bash
# The lab of lecture 4: one Hermes per student (a "pair" in the names below, from D46) behind one public address (Caddy and a Cloudflare quick
# tunnel, no account). Runs in WSL (Windows), Linux or on the Mac with Docker.
#   lab/serve.sh build          build the image
#   lab/serve.sh start 15       asks for the DeepSeek key (not shown, not saved), starts 15 pairs
#   lab/serve.sh check          is everything ready; costs one tiny model call
#   lab/serve.sh stop           removes the pairs and their folders
#   DH_LAB_LOCAL=9130 lab/serve.sh start 2     a rehearsal on this computer only, no public address
# Addresses and passwords: lab/.state/pairs.txt (git-ignored).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); STATE="$HERE/.state"; IMG=${DH_LAB_IMAGE:-dh-lab}
read -ra D <<< "${LAB_DOCKER:-docker}"
ids() { "${D[@]}" ps -aq --filter label=dh-lab; }
stop() { local x; x=$(ids); [ -z "$x" ] || "${D[@]}" rm -fv $x >/dev/null; "${D[@]}" network rm dh-labnet >/dev/null 2>&1 || true; }

start() {
  local n=${1:-15} i p url=""
  if [ -z "${DEEPSEEK_API_KEY:-}" ]; then read -rsp "DeepSeek key: " DEEPSEEK_API_KEY; echo; fi
  DEEPSEEK_API_KEY=$(printf '%s' "$DEEPSEEK_API_KEY" | tr -d ' \r\n\t'); export DEEPSEEK_API_KEY
  [ ${#DEEPSEEK_API_KEY} -ge 20 ] || { echo "the key is too short"; exit 1; }
  [ -z "$(ids)" ] || { echo "the lab is already running; stop removes the pairs' folders"; exit 1; }
  mkdir -p "$STATE"; chmod 700 "$STATE"; : > "$STATE/list"; chmod 600 "$STATE/list"
  "${D[@]}" network create dh-labnet >/dev/null
  { echo ":80 {"
    for i in $(seq "$n"); do printf '  redir /p%s /p%s/\n  handle_path /p%s/* {\n    reverse_proxy dh-lab-%s:9120 {\n      header_up X-Forwarded-Prefix /p%s\n    }\n  }\n' "$i" "$i" "$i" "$i" "$i"; done
    echo '  respond "Откройте адрес со своей карточки." 200'; echo "}"; } > "$STATE/Caddyfile"
  for i in $(seq "$n"); do
    p=$(python3 -c "import secrets; print(''.join(secrets.choice('abcdefghjkmnpqrstuvwxyz23456789') for _ in range(10)))")
    PAIR_PASSWORD=$p "${D[@]}" run -d --init --name "dh-lab-$i" --label dh-lab --network dh-labnet --restart unless-stopped \
      -e DEEPSEEK_API_KEY -e PAIR_PASSWORD "$IMG" >/dev/null
    echo "$i $p" >> "$STATE/list"
  done
  "${D[@]}" create --name dh-lab-proxy --label dh-lab --network dh-labnet ${DH_LAB_LOCAL:+-p 127.0.0.1:$DH_LAB_LOCAL:80} caddy:2.11.9-alpine caddy run --config /etc/caddy/Caddyfile >/dev/null
  "${D[@]}" cp "$STATE/Caddyfile" dh-lab-proxy:/etc/caddy/Caddyfile >/dev/null; "${D[@]}" start dh-lab-proxy >/dev/null
  if [ -n "${DH_LAB_LOCAL:-}" ]; then url="http://127.0.0.1:$DH_LAB_LOCAL"; else
  "${D[@]}" run -d --name dh-lab-tunnel --label dh-lab --network dh-labnet cloudflare/cloudflared:2026.11.0 \
    tunnel --no-autoupdate --protocol http2 --url http://dh-lab-proxy:80 >/dev/null
  for _ in $(seq 40); do
    url=$("${D[@]}" logs dh-lab-tunnel 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -1 || true); [ -z "$url" ] || break; sleep 2
  done
  [ -n "$url" ] || { echo "the tunnel gave no address"; exit 1; }
  sleep 20                                   # public DNS learns the name
  fi
  echo "$url" > "$STATE/url.txt"; : > "$STATE/pairs.txt"; chmod 600 "$STATE/pairs.txt"
  while read -r i p; do printf 'Студент %s\n  адрес   %s/p%s/\n  логин   para\n  пароль  %s\n\n' "$i" "$url" "$i" "$p" >> "$STATE/pairs.txt"; done < "$STATE/list"
  echo "$n pairs are up. Cards: $STATE/pairs.txt"
}

check() {
  local url i bad=0 a; url=$(cat "$STATE/url.txt")
  while read -r i _; do
    a=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$url/p$i/login" || true); [ "$a" = 200 ] || { echo "pair $i: the address answers $a"; bad=1; }
  done < "$STATE/list"
  a=$("${D[@]}" exec -u hermes -e HOME=/opt/data -e HERMES_HOME=/opt/data dh-lab-1 timeout 120 hermes -z "Ответь одним словом. Готово" 2>/dev/null | tr -d '\n' | cut -c1-80 || true)
  echo "$a" | grep -qi "готово" || { echo "the agent did not answer: $a"; bad=1; }
  [ $bad = 0 ] && echo READY || { echo "NOT READY"; exit 1; }
}

case "${1:-}" in
  build) "${D[@]}" build -t "$IMG" "$HERE" ;;
  start) shift; start "$@" ;;
  check) check ;;
  stop) stop; rm -f "$STATE/list" "$STATE/pairs.txt" "$STATE/url.txt"; echo stopped ;;
  *) sed -n 2,10p "$0"; exit 1 ;;
esac
