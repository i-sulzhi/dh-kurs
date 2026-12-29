#!/bin/bash
# Send the worksheet of lecture 4 to a fresh Hermes and keep the answers for the page.
#   lab/record.sh        asks for the DeepSeek key (not shown, not saved); 15 to 40 minutes
# Writes src/lecture4/hermes-runs.js and lab/.state/run/ (project folder, chart, report, sessions).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); IMG=${DH_LAB_IMAGE:-dh-lab}; C=dh-lab-record; OUT="$HERE/.state/run"
if [ -z "${DEEPSEEK_API_KEY:-}" ]; then read -rsp "DeepSeek key: " DEEPSEEK_API_KEY; echo; fi
DEEPSEEK_API_KEY=$(printf '%s' "$DEEPSEEK_API_KEY" | tr -d ' \r\n\t'); export DEEPSEEK_API_KEY
[ ${#DEEPSEEK_API_KEY} -ge 20 ] || { echo "the key is too short"; exit 1; }
docker rm -fv $C >/dev/null 2>&1 || true
PAIR_PASSWORD=$(python3 -c "import secrets; print(secrets.token_hex(8))") docker run -d --init --name $C -e DEEPSEEK_API_KEY -e PAIR_PASSWORD "$IMG" >/dev/null
trap 'docker rm -fv $C >/dev/null 2>&1 || true' EXIT
sleep 25; mkdir -p "$OUT"
python3 -X utf8 "$HERE/record.py" "$C" "$HERE/.." "$OUT"
