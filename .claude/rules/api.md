---
paths:
  - "apps/api/**/*.ts"
  - "packages/contracts/**/*.ts"
---
# API
- Um módulo por domínio: `src/modules/<dominio>/` com `routes.ts`, `service.ts` e testes. Consulta do Prisma fica no serviço; só extraia repositório se houver segunda implementação real.
- Toda rota declara schema de entrada **e de saída** do contrato, e a política de acesso (`public`, `optional`, `authenticated`, `customer`, `admin`). Rota sem política declarada deve falhar na partida.
- Consulta de cliente filtra pelo dono dentro do `where`. Registro de outra pessoa responde 404, não 403.
- Erro segue um formato único `{ code, message, fields? }`: `code` estável para o programa, `message` em português para a pessoa. Erro inesperado responde mensagem genérica com o id da requisição.
- 400 entrada inválida, 401 sem sessão, 403 papel errado, 404 inexistente, 409 conflito (moto ocupada), 429 excesso.
- Listagem sempre paginada e com ordem estável. Escrita pública tem limite de taxa e resiste a envio repetido.
- Log estruturado com `redact` para telefone, documento, cookie e senha.
