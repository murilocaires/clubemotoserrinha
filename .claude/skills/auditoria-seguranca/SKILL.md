---
name: auditoria-seguranca
description: Roteiro de auditoria de segurança e LGPD para a plataforma da locadora. Use ao revisar login, permissão, dado pessoal, upload, webhook, rota pública ou dependência, e antes de publicar.
---
# Auditoria de segurança

Audite o diff e os caminhos que ele alcança. Comece pelo item 1: é onde este tipo de sistema mais falha.

1. **Acesso.** Liste as rotas e a política de cada uma. Com dois clientes e um admin, troque ids em leitura, escrita e arquivo. Teste sem sessão, papel errado e campo extra no corpo (`role`, `status`, `totalCents`).
2. **Sessão.** Cookie `HttpOnly`, `Secure`, `SameSite`; identificador trocado ao entrar e invalidado ao sair e ao mudar senha; nada de token em `localStorage`. Escrita por cookie valida a origem. Resposta igual para conta existente e inexistente. Senha com Argon2id. Admin com segundo fator é recomendado.
3. **Entrada.** Zod em tudo, limite de tamanho, SQL bruto só parametrizado, URL externa controlada, redirecionamento só interno.
4. **Regra de negócio.** Preço vindo do cliente é ignorado. Reserva repetida, simultânea ou em estado errado é recusada. Código público não é adivinhável.
5. **Arquivos.** Tipo verificado pelo conteúdo, tamanho limitado, nome gerado, metadados removidos. Documento de cliente em área privada, com link curto e acesso registrado.
6. **Dados pessoais.** Cada campo tem finalidade e prazo. Nada em log, URL, cache compartilhado ou mensagem de erro. Existe caminho para exportar e excluir.
7. **Exposição.** CSP, HSTS, `nosniff`, `frame-ancestors`; CORS restrito; limite de taxa em login e solicitação; erro sem detalhe interno; documentação da API fechada em produção.
8. **Cadeia.** `pnpm audit --prod`, dependência nova justificada, lockfile no commit, busca por segredo no diff e no histórico.

Severidade: **crítico** toma o sistema ou vaza dados em massa; **alto** acessa dado ou ação de outro; **médio** exige condição incomum; **baixo** é reforço.
