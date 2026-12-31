# 0001 Stack e versões

**Status:** aceito. **Data:** 2026-12-31 (versões conferidas no registro do npm nesta data).

| Peça | Versão | Observação |
|---|---|---|
| Node.js | 24 LTS (mínimo 22.18) | Mesma versão em dev, CI e produção |
| pnpm workspaces + Turborepo | pnpm 10.28, turbo 2.x | Só aceita versão publicada há 3 dias ou mais |
| TypeScript | **6.0.x**, não 7 | O `next build` com TS 7 depende da opção experimental `useTypeScriptCli` |
| Next.js / React | 16.x / 19.x | App Router |
| Fastify | 5.x | Roda TypeScript direto no Node, sem etapa de build. Com `fastify-type-provider-zod` 7 |
| Zod | 4.x | Contratos compartilhados |
| Prisma | **7.10.x**, não 8 | A 8.0 é uma reescrita publicada em 22/12/2026. A linha 7 tem manutenção anunciada de 18 meses. Reavaliar após alguns meses |
| Banco | PostgreSQL | Restrição de exclusão por intervalo impede dupla reserva no próprio banco |
| Tailwind CSS | 4.x | Tokens em CSS com `@theme` |
| Lint e formatação | Biome 2.x | Uma ferramenta só |
| Testes | Vitest 5, Playwright 1.63 | Versão do Playwright igual à do navegador do ambiente Claude na nuvem |

**Atenção:** `npm install prisma` ou `typescript` sem versão instala a linha errada. Sempre fixe a versão.
