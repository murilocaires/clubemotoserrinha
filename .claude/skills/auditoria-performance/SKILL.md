---
name: auditoria-performance
description: Metas e método para medir desempenho de páginas, JavaScript, API e banco. Use ao concluir página pública, listagem ou consulta nova, e antes de publicar.
---
# Auditoria de desempenho

## Metas iniciais (propostas)
| Métrica | Meta | Condição |
|---|---|---|
| LCP | até 2,5s | celular simulado, 4G lento |
| CLS | até 0,1 | idem |
| INP | até 200ms | dados reais; no laboratório use TBT até 200ms |
| JavaScript inicial, página pública | até 150KB comprimido | por rota |
| API de leitura, p95 | até 200ms | local, com volume realista |
| Consulta | sem varredura completa em tabela que cresce | `EXPLAIN (ANALYZE, BUFFERS)` |

## Método
1. Versão de produção com seed volumoso: 50 unidades, 5 mil reservas, 2 mil clientes.
2. Lighthouse no modo celular, três execuções, mediana. O Chromium do ambiente Claude na nuvem está em `/opt/pw-browsers/chromium` (use `--headless --no-sandbox`).
3. Carga curta nas rotas de disponibilidade e lista. Só no ambiente local.
4. Conte as consultas por requisição: se crescem com o número de itens, é N+1.
5. Mude uma coisa por vez e meça de novo.

## Suspeitos de sempre
Foto grande sem `sizes`, `"use client"` alto demais na árvore, biblioteca de data ou gráfico inteira, fonte externa, disponibilidade consultada por moto em laço, falta de índice em `(bikeId, startDate)`.
