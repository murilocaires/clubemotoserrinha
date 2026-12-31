#!/usr/bin/env bash
# Sobe o site e mostra o endereço e as contas de teste. Pode rodar de novo sem problema.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source .env.demo

ready() { curl -fsS -o /dev/null http://localhost:3000/motos 2> /dev/null; }
if ! ready; then
  (cd apps/api && NODE_ENV=development setsid nohup node src/server.ts > /tmp/api.log 2>&1 &)
  (cd apps/web && API_URL=http://127.0.0.1:3333 setsid nohup npx next start -p 3001 > /tmp/web.log 2>&1 &)
  (setsid nohup node .devcontainer/porta.mjs > /tmp/porta.log 2>&1 &)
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
