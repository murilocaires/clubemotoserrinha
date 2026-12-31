---
paths:
  - "{apps,packages,e2e}/**/*.{ts,tsx}"
---
# TypeScript
- `strict` e `noUncheckedIndexedAccess` ligados. Sem `any`, sem `!` e sem `as` para calar o compilador (`as const` e `satisfies` são bem-vindos).
- Tipo derivado do schema: `z.infer`. Não escreva a interface à mão ao lado.
- Estados exclusivos são união discriminada, não vários booleanos.
- Valor monetário leva sufixo `Cents`; data de calendário é string `AAAA-MM-DD`; instante é UTC com sufixo `At`.
- Importe entre pacotes pelo nome (`@clube/contracts`), nunca por caminho relativo que sai do pacote. `apps/web` não importa `packages/db`.
- Comentário explica o motivo que o código não mostra.
