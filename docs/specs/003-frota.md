# 003 Painel: frota

**Problema e usuário:** a equipe cadastra as próprias motos, preços e fotos, sem depender de programador.
**Regras aplicadas:** RN-02, RN-03, RN-05, RP-02, RP-03, RP-11, RP-12, RP-20, RP-21.
**Fora do escopo:** várias fotos por modelo, ordem manual no site, manutenção com data prevista.

## Critérios de aceite
- [x] CA-1 **Lista.** Vejo cada modelo com foto, preços, quantas motos tem e se está no site. Sem modelos, a tela convida a cadastrar.
- [x] CA-2 **Cadastrar.** Informo nome e preço do dia; semana e mês são opcionais. O modelo nasce fora do site e sigo direto para a foto e as placas.
- [x] CA-3 **Preços.** Digito em reais (`85`, `85,50`, `1.650,00`). Valor inválido é explicado no campo. Mudar o preço não altera pedido já feito.
- [x] CA-4 **Foto.** Envio JPG, PNG ou WebP de até 10 MB, inclusive a foto direta do celular. Arquivo que não é imagem é recusado. O site mostra a nova foto na hora.
- [x] CA-5 **Motos.** Acrescento cada moto pela placa, sem repetir, e mudo a situação: disponível, em manutenção ou inativa. Placa sem nenhuma reserva ligada a ela pode ser excluída; a que saiu de uma reserva por troca conta como sem reserva, e a troca continua no histórico.
- [x] CA-6 **Proteção.** Moto com reserva confirmada ou em andamento não pode ser inativada. Moto em manutenção não é entregue.
- [x] CA-7 **Site.** Coloco e tiro o modelo do site. Só aparece no site se também tiver moto não inativa, e a tela explica isso.
- [x] CA-8 **Excluir.** Modelo sem nenhum pedido pode ser excluído, com confirmação. Com pedido, a tela orienta a tirar do site.
- [x] CA-9 **Histórico.** Mudança de preço, situação e exclusão ficam na auditoria.
- [x] CA-10 **Uso.** Funciona em 360px e só com teclado; trata carregando, vazio, erro e sucesso.

## Plano técnico
- Rotas `/admin/bike-models` e `/admin/bikes`; foto em corpo binário (`POST /admin/bike-models/:id/photo`), guardada conforme a ADR 0003.
- O endereço no site nasce do nome e não muda ao renomear, para não quebrar link compartilhado.
- Telas: `/admin/frota`, `/admin/frota/nova`, `/admin/frota/[id]`.

## Evidências
| Critério | Como foi verificado | Resultado |
|---|---|---|
| CA-1 a CA-8 | `apps/api/test/fleet.test.ts` e `e2e/frota.spec.ts` | Passou. Foto direta de um iPhone não verificada |
| CA-9 | `apps/api/test/panel-lists.test.ts` e `e2e/agenda.spec.ts` | Passou |
| CA-10 | E2E em 360px e 1280px, foco após excluir, recusar e voltar | Passou. Safari e leitor de tela não verificados |
