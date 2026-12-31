#!/usr/bin/env bash
# Roda uma vez, quando o ambiente de demonstração é criado.
set -euo pipefail
cd "$(dirname "$0")/.."

npm install --global pnpm@10.28.0
pnpm install --frozen-lockfile
export DATABASE_URL=postgresql://clube:clube@localhost:5432/clube
for _ in $(seq 60); do (: > /dev/tcp/localhost/5432) 2> /dev/null && break; sleep 1; done
pnpm --filter @clube/db migrate:deploy
pnpm db:seed

# Senhas novas em cada ambiente: o repositório é público.
if [ ! -f .env.demo ]; then
  printf 'ADMIN_PASSWORD=equipe-%s\nCUSTOMER_PASSWORD=cliente-%s\n' \
    "$(openssl rand -hex 4)" "$(openssl rand -hex 4)" > .env.demo
fi
pnpm --filter @clube/api demo
pnpm build
