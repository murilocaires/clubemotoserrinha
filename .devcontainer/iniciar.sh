#!/usr/bin/env bash
# Sobe o site e mostra o endereço e as contas de teste. Pode rodar de novo sem problema.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source .env.demo

# /health também confere o banco. Fixar o banco local evita que a demonstração use outro por engano.
ready() {
  curl -fsS -o /dev/null http://127.0.0.1:3333/health 2> /dev/null &&
    curl -fsS -o /dev/null http://localhost:3000/entrar 2> /dev/null
}
start() { # pasta, registro, comando
  (cd "$1" && shift 2 && exec setsid nohup "$@") > "$2" 2>&1 < /dev/null &
}
if ! ready; then
  start apps/api /tmp/api.log env NODE_ENV=development \
    DATABASE_URL=postgresql://clube:clube@localhost:5432/clube node src/server.ts
  start apps/web /tmp/web.log env API_URL=http://127.0.0.1:3333 npx next start -p 3001
  start . /tmp/porta.log node .devcontainer/porta.mjs
  for _ in $(seq 60); do ready && break; sleep 1; done
fi
if ! ready; then
  echo "O site não subiu. Veja /tmp/api.log, /tmp/web.log e /tmp/porta.log."
  exit 1
fi

url=http://localhost:3000
[ -z "${CODESPACE_NAME:-}" ] || url="https://$CODESPACE_NAME-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
cat <<TEXTO

  O site está no ar: $url

  Painel da locadora   equipe@example.com    $ADMIN_PASSWORD
  Área do cliente      cliente@example.com   $CUSTOMER_PASSWORD
  As duas contas entram em: $url/entrar

TEXTO
