# 006 Operação da loja

**Problema e usuário:** a equipe precisa resolver no painel o que acontece no balcão, cada pessoa com o seu acesso.
**Regras aplicadas:** RN-02, RN-06, RP-01, RP-02, RP-11, RP-12, RP-19, RP-20, RP-30 a RP-33.
**Fora do escopo:** pagamento, aviso com o painel fechado, papéis além de administrador e atendente.

## Critérios de aceite
- [x] CA-1 **Prorrogar.** Mudo a devolução de uma locação na rua e vejo o novo total e a diferença antes de salvar. O histórico guarda antes e depois.
- [x] CA-2 **Sem dupla locação.** Se outra reserva espera a moto, a mudança é recusada e leio a partir de quando e qual pedido.
- [x] CA-3 **Mudar datas.** Reserva que ainda não saiu muda retirada e devolução; se a moto dela não estiver livre, passa para outra igual.
- [x] CA-4 **Balcão.** Escolho datas, moto e cliente e a locação já fica confirmada. Repetir o envio não duplica.
- [x] CA-5 **Equipe.** Crio o acesso com a minha senha, envio o link e a pessoa cria a dela. Tirar o acesso derruba a sessão na hora.
- [x] CA-6 **Atendente.** Não vê nem alcança frota, preços, equipe e histórico, nem chamando a api direto.
- [x] CA-7 **Aviso.** Com o painel aberto, pedido novo aparece em até 20 segundos, com som se eu ligar.
- [x] CA-8 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso.

## Plano técnico
- `Booking_no_overlap` continua sendo a garantia: datas e balcão passam por ela, inclusive ao mesmo tempo.
- `config.access` ganhou `staff` (administrador e atendente); `admin` passou a ser só o administrador. O papel é lido a cada requisição.
- Mudanças de equipe entram em fila e conferem de novo quem está pedindo: dois administradores não se retiram ao mesmo tempo.
- O aviso consulta `GET /admin/bookings/latest` a cada 20 segundos e ao voltar para a aba.

## Riscos
- O navegador só toca som depois de um toque na página. No Android o aviso do sistema não aparece, só o da tela e o som.
- Acesso devolvido volta com a senha antiga; na dúvida, gere um link novo.

- Se a sessão vence antes de confirmar um registro sem resposta no balcão, a tela vai para "Entrar" e esquece o envio: confira em Pedidos antes de refazer.

## Evidências
| Critério | Como foi verificado |
|---|---|
| CA-1 a CA-3 | `counter.test.ts` prorrogação, conflito, simultaneidade e troca de moto; `operacao.spec.ts` "prorroga…" |
| CA-4 | `counter.test.ts` balcão, reenvio simultâneo e recusas; `operacao.spec.ts` "registra a locação…" |
| CA-5, CA-6 | `staff.test.ts` cada rota por papel, link, sessão e retirada simultânea; `operacao.spec.ts` "dá acesso…" |
| CA-7 | `counter.test.ts` "o aviso traz…"; `operacao.spec.ts` "painel aberto avisa…". O som em si não é testado |
