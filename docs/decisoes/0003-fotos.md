# 0003 Fotos das motos no PostgreSQL

**Status:** decidido.

## Contexto
A equipe envia as fotos pelo painel. São poucas dezenas, uma por modelo. A ADR 0002 pede que nada fique em disco local e cita armazenamento compatível com S3, que exige conta, credencial e possivelmente custo.

## Decisão
A api converte a foto para WebP de até 1.200px (cerca de 100 KB), sem metadados, e a guarda em uma tabela própria. A web serve em `/fotos/<id>` com cache permanente, porque foto nova tem id novo, e o `next/image` gera os tamanhos menores.

## Consequências
Nenhum serviço a mais: o backup do banco já inclui as fotos. Se houver galeria ou documentos de cliente, troca-se por S3 mudando só o módulo `photos`.
