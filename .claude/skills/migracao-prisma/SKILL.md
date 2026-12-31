---
name: migracao-prisma
description: Como alterar o schema e criar migração segura com Prisma 7 e PostgreSQL. Use ao mudar packages/db, índice, restrição ou seed.
---
# Migração com Prisma

Prisma fixado em 7.10.x. A linha 8 é outra API: não instale sem versão e não siga exemplo dela. Documentação: https://www.prisma.io/docs/orm/v7

1. Em `packages/db`, edite o schema e gere sem aplicar: `pnpm exec prisma migrate dev --create-only --name <verbo_objeto>`.
2. **Leia o SQL.** Acrescente à mão o que o Prisma não expressa: exclusão, `CHECK`, índice parcial.
3. Na raiz, `pnpm db:migrate` aplica e regenera o cliente. Rode o seed e `pnpm check`.
4. Rode `pnpm db:migrate` de novo: não pode querer desfazer o SQL manual.

## Mudança segura
A versão antiga ainda está no ar enquanto a migração roda.

| Quero | Faça |
|---|---|
| Coluna obrigatória | criar opcional, preencher, tornar obrigatória na publicação seguinte |
| Renomear | criar nova, gravar nas duas, copiar, trocar leitura, remover depois |
| Remover | parar de usar em uma publicação, apagar na seguinte, com aval da pessoa |

Migração commitada não se edita: crie outra. `db push` e `migrate reset` são barrados por hook. Em produção só `prisma migrate deploy`, depois de backup.
