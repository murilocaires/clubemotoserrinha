---
name: criar-endpoint
description: Passo a passo para criar ou alterar rota na API Fastify com contrato Zod, autorização, serviço e testes. Use ao trabalhar em apps/api.
---
# Criar endpoint

1. **Contrato.** Confirme em `packages/contracts` a entrada, a saída e os erros. Não existe? Pare e peça ao arquiteto.
2. **Teste primeiro.** Sucesso, entrada inválida, sem sessão, papel errado, registro de outro cliente e o conflito, se houver.
3. **Serviço.** Função que recebe dependências (banco, relógio) por parâmetro. Regra pura separada do acesso ao banco. Várias escritas, uma transação, sem chamada externa dentro dela.
4. **Rota.** Schema de entrada e saída, política de acesso, limite de taxa se for pública. A rota não contém regra.
5. **Consulta.** `select` só do necessário, sem N+1, índice para o filtro usado. Listagem paginada.
6. **Prove.** `pnpm check` e uma chamada real a cada caso do passo 2.

Integração externa: tempo limite, repetição só do que é idempotente. Webhook: valide a assinatura sobre o corpo bruto e grave o id do evento com `UNIQUE` antes de processar.
