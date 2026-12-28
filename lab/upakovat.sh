#!/bin/sh
# `upakovat`: the project folder and the pair's own skills in one zip, for the file panel.
set -eu
name="proekt-$(date +%Y-%m-%d-%H%M).zip"
H=${HERMES_HOME:-/opt/data}; tmp=$(mktemp -d); out=/work/zabrat
mkdir -p "$out"; cd /work
zip -qr "$tmp/$name" . -x '*/__pycache__/*' -x 'zabrat/*'
{ echo "Агент. Hermes $(hermes --version 2>/dev/null | grep -o 'v[0-9][0-9.]*' | head -1)"
  echo "Модель. $(sed -n 's/^ *default: *//p' /etc/hermes/config.yaml | head -1)"
  echo "Собрано. $(date -u +%Y-%m-%dT%H:%MZ)"; } > "$tmp/AGENT.txt"
find "$H/skills" -name SKILL.md 2>/dev/null | while read -r f; do
  d=$(dirname "$f"); s=$(basename "$d")
  grep -q "^$s:" "$H/skills/.bundled_manifest" 2>/dev/null && continue
  mkdir -p "$tmp/skills"; cp -R "$d" "$tmp/skills/$s"
done
(cd "$tmp" && zip -qr "$name" AGENT.txt $([ -d skills ] && echo skills))
mv "$tmp/$name" "$out/$name"; rm -rf "$tmp"
echo "Готово, zabrat/$name. Скачайте этот файл из панели файлов."
