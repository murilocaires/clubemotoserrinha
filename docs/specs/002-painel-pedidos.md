# 002 Painel: entrar e atender pedidos

**Problema e usuário:** a equipe da loja precisa ver os pedidos do site e responder rápido, quase sempre pelo celular.
**Fluxo:** entrar com e-mail e senha; o início mostra o que precisa de ação hoje; no pedido, confirmar com uma unidade, recusar, entregar, receber ou cancelar.
**Regras aplicadas:** RN-02, RN-03, RP-05, RP-06, RP-08, RP-11, RP-14, RP-16 a RP-19.
**Fora do escopo:** frota e fotos (spec 003), agenda, clientes e troca de senha pela tela (spec 004), reserva criada pela equipe, cobrança de atraso.

## Critérios de aceite
- [x] CA-1 **Acesso.** Sem sessão, toda página do painel leva a "Entrar" e toda rota `/admin` da api responde 401; conta sem papel de administrador recebe 403.
- [x] CA-2 **Entrar.** Com dados certos, chego ao início. Com e-mail ou senha errados, leio a mesma mensagem e o e-mail digitado fica. Depois de 5 erros em 15 minutos, preciso esperar.
- [x] CA-3 **Sair.** Depois de sair, a sessão antiga não abre mais nada. Ela também vence em 7 dias.
- [x] CA-4 **Início.** Vejo pedidos por responder, retiradas e devoluções de hoje e atrasos, com um toque até cada pedido.
- [x] CA-5 **Confirmar.** Dado um pedido pendente, escolho uma unidade livre e a reserva passa a ocupar a agenda. Duas pessoas confirmando a mesma unidade ao mesmo tempo: só uma consegue e a outra lê o motivo.
- [x] CA-6 **Sem unidade.** Se nenhuma unidade está livre no período, leio isso e posso recusar.
- [x] CA-7 **Andamento.** Só aparecem ações que o estado permite; entregar e receber mudam o estado; ação repetida ou fora de ordem é recusada sem mudar nada.
- [x] CA-8 **Atraso.** Moto não devolvida no prazo aparece como atrasada e não é oferecida para retirada enquanto não voltar.
- [x] CA-9 **Falar com o cliente.** Do pedido abro a conversa do WhatsApp com a mensagem pronta. Contato já apagado aparece como tal.
- [x] CA-10 **Histórico.** Cada mudança registra quem, quando e o quê, sem dado pessoal do cliente.
- [x] CA-11 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso.

## Plano técnico
- **Sessão:** token aleatório no cookie `HttpOnly`, `SameSite=Lax` e, fora do desenvolvimento, `Secure` com prefixo `__Host-`; o banco guarda só o SHA-256 dele. A web repassa o cookie à api e recusa escrita vinda de outra origem.
- **Senha:** Argon2id. A primeira conta nasce de `pnpm admin:create`, que também redefine a senha e derruba as sessões.
- **Mudança de estado:** uma rota só, `POST /admin/bookings/:id/status`, com a tabela de transições em um lugar. O pedido é travado antes de ler, então ações simultâneas passam uma por vez; `Booking_no_overlap` e o índice de uma locação em andamento por unidade são a garantia final.
- **Telas:** `/entrar`, `/admin`, `/admin/pedidos`, `/admin/pedidos/[id]`. Tabela no desktop, cartões no celular.

## Riscos
- O limite de tentativas conta por e-mail e IP juntos, e por IP. Quem troca de IP continua tentando: a defesa é a senha gerada, longa. Segundo fator fica para antes da produção (F4).

## Evidências
| Critério | Como foi verificado | Resultado |
|---|---|---|
| CA-1, 2, 3 | `apps/api/test/auth.test.ts` e `e2e/painel.spec.ts` | Passou |
| CA-4 a CA-8, CA-10 | `apps/api/test/admin-bookings.test.ts` (com confirmações simultâneas) e `e2e/painel.spec.ts` | Passou |
| CA-9 | `apps/web/src/lib/whatsapp.test.ts` e telas conferidas | Passou |
| CA-11 | E2E em 360px e 1280px, foco após cada ação | Passou. Safari e leitor de tela não verificados |
