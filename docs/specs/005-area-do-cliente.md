# 005 Área do cliente

**Problema e usuário:** quem pediu uma moto quer saber em que pé está o pedido e rever suas locações, sem perguntar à loja.
**Fluxo:** pedir uma moto (com ou sem conta), criar a conta ou entrar, acompanhar em "Minhas reservas", manter os dados em dia.
**Regras aplicadas:** RN-01 a RN-03, RP-01, RP-04, RP-06, RP-07, RP-14, RP-22 a RP-27.
**Fora do escopo:** CPF, CNH e outros documentos (PA-05), pagamento (RP-09), avisos automáticos por e-mail ou WhatsApp.

## Critérios de aceite
- [x] CA-1 **Criar conta.** Informo nome, WhatsApp, e-mail e senha e já entro. E-mail repetido e dado inválido são explicados no campo, sem perder o que digitei.
- [x] CA-2 **Entrar.** A mesma tela serve ao cliente e à equipe, e cada um vai para a sua área. Um não abre a área do outro.
- [x] CA-3 **Pedir sem conta.** Continua possível. Na confirmação posso criar a conta ou entrar, e trago aquele pedido para mim respondendo "Este pedido é seu?".
- [x] CA-4 **Pedir com conta.** Nome e WhatsApp já vêm preenchidos e o pedido entra na minha lista.
- [x] CA-5 **Minhas reservas.** Vejo as atuais, com a situação e o que acontece agora, separadas do histórico.
- [x] CA-6 **Só o que é meu.** Reserva de outra pessoa responde como inexistente, mesmo que use o meu WhatsApp.
- [x] CA-7 **Cancelar.** Cancelo um pedido ainda sem resposta, com confirmação. Se a equipe respondeu no mesmo instante, leio isso e nada muda. O painel mostra que foi o cliente.
- [x] CA-8 **Meus dados.** Mudo o nome e, com a senha, o WhatsApp; pedidos já feitos não mudam. Troco a senha informando a atual.
- [x] CA-9 **Esqueci a senha.** A equipe gera, no pedido ou pelo e-mail da conta, um link de uso único, que vale 24 horas, e envia ao WhatsApp da conta. Ao usar, as sessões antigas caem.
- [x] CA-10 **Excluir conta.** Com a senha, excluo minha conta e meus dados somem dela. Com pedido em aberto, leio o que resolver antes.
- [x] CA-11 **Privacidade.** Uma página pública diz em linguagem simples que dados são guardados, para quê, por quanto tempo e como pedir a exclusão, igual ao que o sistema faz. Os formulários levam a ela.
- [x] CA-12 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso. Fora dos buscadores.

## Plano técnico
- `Booking.customerId` liga o pedido à conta. O WhatsApp digitado não é prova de nada: qualquer pessoa pode digitar o número de outra.
- O pedido feito sem conta é ligado pela chave de envio (`idempotencyKey`), sorteada no navegador de quem pediu e que ninguém mais conhece. Vale por 24 horas.
- O link de senha leva o código depois do `#`, que o navegador não envia ao servidor. O banco guarda só o SHA-256 dele.
- Telas: `/criar-conta`, `/entrar`, `/nova-senha`, `/app`, `/app/reservas/[id]`, `/app/dados`.

## Riscos
- E-mail não é confirmado, por não haver serviço de envio. Conta criada com o e-mail de outra pessoa não dá acesso a dado algum dela.
- "E-mail já tem conta" revela que o e-mail existe; o limite de tentativas por IP segura a varredura.

## Evidências
| Critério | Como foi verificado | Resultado |
|---|---|---|
| CA-1, CA-3 | `cliente.spec.ts` "pede sem conta…" e "e-mail repetido…"; `account.test.ts` cadastros simultâneos e chave de envio | Passou |
| CA-2 | `cliente.spec.ts` "cada conta vai para a sua área…"; `account.test.ts` 401 e 403 em cada rota | Passou |
| CA-4, CA-5, CA-7 | `cliente.spec.ts` "pede com a conta…"; `account.test.ts` separação do histórico e corrida entre confirmar e cancelar | Passou |
| CA-6 | `cliente.spec.ts` "a reserva de outra pessoa…"; `account.test.ts` leitura, cancelamento e chave alheia | Passou |
| CA-8, CA-10 | `cliente.spec.ts` "muda os dados e exclui a conta"; `account.test.ts` exclusão, também simultânea a pedido e mudança de dados | Passou |
| CA-9 | `cliente.spec.ts` "a equipe gera o link…"; `account.test.ts` uso único simultâneo e vencimento | Passou |
| CA-11 | `cliente.spec.ts` abertura pelo rodapé; cada afirmação conferida no código na revisão | Passou |
| CA-12 | Suíte em 360px e computador com `expectNoSideScroll`, foco e teclado; capturas revistas | Passou |

Não verificado: iPhone/Safari, leitor de tela e envio real pelo WhatsApp.
