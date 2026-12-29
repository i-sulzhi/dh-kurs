#!/bin/sh
# Start-up of one pair's container. Needs DEEPSEEK_API_KEY and PAIR_PASSWORD in the environment.
set -eu
: "${DEEPSEEK_API_KEY:?set DEEPSEEK_API_KEY}"
: "${PAIR_PASSWORD:?set PAIR_PASSWORD}"
H=/opt/data
py=/opt/hermes/.venv/bin/python
mkdir -p "$H/plugins" /work
if [ ! -e "$H/.lab-ready" ]; then
  cp /lab/config.yaml "$H/config.yaml"
  echo "lab: the pair writes its own skills" > "$H/.no-bundled-skills"
  cp -R /lab/plugin/. "$H/plugins/"
  cp -R /lab/seed/. /work/
  (cd /opt/hermes && $py -c 'from hermes_cli.default_soul import DEFAULT_SOUL_MD as s; print(s)'; cat /lab/soul.md) > "$H/SOUL.md"
  hash=$(cd /opt/hermes && $py -c 'import os; from plugins.dashboard_auth.basic import hash_password; print(hash_password(os.environ["PAIR_PASSWORD"]))')
  # Without a fixed secret Hermes makes a new one when a plugin is switched on, and the pair is signed out.
  secret=$($py -c 'import secrets; print(secrets.token_hex(32))')
  printf 'dashboard:\n  basic_auth:\n    username: para\n    password_hash: "%s"\n    secret: "%s"\n' "$hash" "$secret" >> "$H/config.yaml"
  unset secret
  : > "$H/.lab-ready"
fi
unset PAIR_PASSWORD
chown -R hermes:hermes "$H" /work
cd /work
# `hermes webapp` hands the chat to its gateway and returns, so sleep holds the container (--init).
setpriv --reuid hermes --regid hermes --init-groups env HOME="$H" HERMES_HOME="$H" SHELL=/bin/bash \
  hermes webapp --skip-build --no-open > /tmp/webapp.log 2>&1 &
exec sleep infinity
