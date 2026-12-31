# 004 Painel: agenda, clientes, histórico e senha

**Problema e usuário:** a equipe precisa ver de relance quais motos estão livres, achar um cliente e saber quem mudou o quê.
**Regras aplicadas:** RN-02, RN-03, RP-01, RP-08, RP-14, RP-16, RP-17, RP-19.
**Fora do escopo:** criar reserva pela agenda, cadastro completo do cliente com documentos (F3), contas da equipe pela tela.

## Critérios de aceite
- [x] CA-1 **Agenda.** Vejo 14 dias por moto, com as reservas confirmadas e em andamento, a manutenção e o que está livre. Avanço e volto no tempo, escolho a data e volto para hoje.
- [x] CA-2 **Do dia ao pedido.** Tocar em uma reserva abre o pedido. O dia da devolução aparece livre; moto atrasada segue ocupada até hoje.
- [x] CA-3 **Clientes.** Vejo quem já pediu pelo WhatsApp, sem repetir pessoa, com quantas locações fez. Busco por nome, sem precisar de acento, ou por parte do telefone. O que digito não vai para o endereço da página.
- [x] CA-4 **Outros pedidos.** No pedido, vejo os outros do mesmo WhatsApp.
- [x] CA-5 **Histórico.** Vejo as mudanças de toda a equipe, das mais novas às mais antigas, com quem, quando, o quê e, no preço, de quanto para quanto. Sem dado pessoal de cliente.
- [x] CA-6 **Senha.** Troco minha senha informando a atual. As outras sessões caem e a minha continua. Errar a atual conta no limite de tentativas.
- [x] CA-7 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso.

## Plano técnico
- Cliente não é uma tabela nova: é o WhatsApp dos pedidos. Contato apagado (RP-14) some da lista sozinho.
- Busca de cliente em `POST`, para nome e telefone não ficarem em URL nem em log de acesso.
- A agenda é uma tabela HTML com reservas em `colspan`; o cálculo das faixas é função pura e testada.

## Evidências
| Critério | Como foi verificado | Resultado |
|---|---|---|
| CA-1, CA-2 | `apps/web/src/lib/agenda.test.ts`, `apps/api/test/panel-lists.test.ts` e `e2e/agenda.spec.ts` | Passou |
| CA-3, CA-4 | `apps/api/test/panel-lists.test.ts` e `e2e/agenda.spec.ts` | Passou |
| CA-5 | `apps/web/src/lib/audit.test.ts`, `apps/api/test/panel-lists.test.ts` e E2E | Passou |
| CA-6 | `apps/api/test/panel-lists.test.ts` e E2E | Passou |
| CA-7 | E2E em 360px e 1280px | Passou. Safari e leitor de tela não verificados |
