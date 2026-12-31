---
name: verificar
description: Portão de qualidade antes de dizer que algo está pronto, com checagens automáticas e o fluxo exercitado de verdade. Use ao terminar qualquer mudança de código e antes de commit.
---
# Verificar

1. Rode `pnpm check` e leia a saída inteira. Falha antiga também conta: corrija ou relate.
2. Rode os E2E do fluxo tocado: `pnpm test:e2e --trace off <arquivo>`.
3. Use a mudança de verdade: suba o sistema e percorra o fluxo. Tela, em 360px e 1280px, com console limpo; rota, com chamada real incluindo um caso de erro.
4. Confira o diff: nada fora do escopo, sem arquivo esquecido, segredo, `console.log` ou teste desligado.
5. Compare com os critérios de aceite, um a um.

Relate em tabela: checagem, comando ou passo, resultado. "Não verificado" é resposta aceitável; "deve funcionar" não é. Nunca afrouxe teste, regra de lint ou tipo para ficar verde.

Se um comando ainda não existe porque a F0 não terminou, diga isso.
