# 005 Área do cliente

**Problema e usuário:** quem pediu uma moto quer saber em que pé está o pedido e rever suas locações, sem perguntar à loja.
**Fluxo:** pedir uma moto (com ou sem conta), criar a conta ou entrar, acompanhar em "Minhas reservas", manter os dados em dia.
**Regras aplicadas:** RN-01 a RN-03, RP-01, RP-04, RP-06, RP-07, RP-14, RP-22 a RP-27.
**Fora do escopo:** CPF, CNH e outros documentos (PA-05), pagamento (RP-09), avisos automáticos por e-mail ou WhatsApp.

## Critérios de aceite
- [ ] CA-1 **Criar conta.** Informo nome, WhatsApp, e-mail e senha e já entro. E-mail repetido e dado inválido são explicados no campo, sem perder o que digitei.
- [ ] CA-2 **Entrar.** A mesma tela serve ao cliente e à equipe, e cada um vai para a sua área. Um não abre a área do outro.
- [ ] CA-3 **Pedir sem conta.** Continua possível. Na confirmação posso criar a conta ou entrar, e aquele pedido passa a aparecer para mim.
- [ ] CA-4 **Pedir com conta.** Nome e WhatsApp já vêm preenchidos e o pedido entra na minha lista.
- [ ] CA-5 **Minhas reservas.** Vejo as atuais, com a situação e o que acontece agora, separadas do histórico.
- [ ] CA-6 **Só o que é meu.** Reserva de outra pessoa responde como inexistente, mesmo que use o meu WhatsApp.
- [ ] CA-7 **Cancelar.** Cancelo um pedido ainda sem resposta, com confirmação. Se a equipe respondeu no mesmo instante, leio isso e nada muda. O painel mostra que foi o cliente.
- [ ] CA-8 **Meus dados.** Mudo nome e WhatsApp; pedidos já feitos não mudam. Troco a senha informando a atual.
- [ ] CA-9 **Esqueci a senha.** A equipe gera no pedido um link de uso único, que vale 24 horas, e envia ao WhatsApp da conta. Ao usar, as sessões antigas caem.
- [ ] CA-10 **Excluir conta.** Com a senha, excluo minha conta e meus dados somem dela. Com pedido em aberto, leio o que resolver antes.
- [ ] CA-11 **Privacidade.** Uma página pública diz em linguagem simples que dados são guardados, para quê, por quanto tempo e como pedir a exclusão, igual ao que o sistema faz. Os formulários levam a ela.
- [ ] CA-12 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso. Fora dos buscadores.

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
