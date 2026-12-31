---
paths:
  - "**/*.{test,spec}.{ts,tsx}"
  - "e2e/**"
---
# Testes
- Nome do teste diz a regra em português: "não confirma a moto já ocupada no período".
- Regra pura: unidade, sem mock. Rota: `app.inject` com PostgreSQL real. Fluxo crítico: Playwright em celular e desktop.
- Data e hora são injetadas. Nenhum teste depende do dia em que roda.
- Cada teste cria os próprios dados e roda em paralelo e em qualquer ordem.
- Teste o comportamento, não a implementação. Snapshot grande não prova nada.
