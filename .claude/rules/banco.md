---
paths:
  - "packages/db/**"
---
# Banco
- PostgreSQL com Prisma 7 fixado. Ver a skill `migracao-prisma`.
- Dinheiro `Int` em centavos. Retirada e devolução `@db.Date`. Instantes `@db.Timestamptz`.
- A reserva guarda cópia do preço e das condições do momento: mudar a tabela não altera reserva antiga.
- O que é regra vira `CHECK`, `UNIQUE`, chave estrangeira ou restrição de exclusão. Se o Prisma não expressa, escreva no SQL da migração.
- Moto e cliente com histórico são inativados, não apagados. Exclusão por LGPD anonimiza os dados pessoais.
- Ação administrativa que muda reserva, preço ou acesso grava auditoria: quem, quando, o quê, antes e depois.
- Seed só com pessoas e documentos obviamente fictícios.
