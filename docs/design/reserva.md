# Reserva pelo site (F1)

Spec: `docs/specs/001-reserva.md`. Textos citados aqui são provisórios; os finais vivem em `apps/web/src/content`.
Aparência: `docs/design/identidade.md`. São três telas: home, catálogo (`/motos`) e página da moto (`/motos/[slug]`), onde simular, pedir e ver a confirmação acontecem no mesmo endereço.

## Home
Abertura com foto, busca por datas, três vantagens, três motos, como funciona, dúvidas, chamada final e rodapé. A busca leva ao catálogo com as datas na URL.

## Catálogo
Busca por datas, filtro por categoria (na URL) e todos os cartões. Sem datas, o cartão diz "Consulte as datas"; com datas, traz "Disponível" ou "Indisponível" e o total. Período inválido mostra o erro no campo e volta aos cartões sem total.

- **Carregando:** texto com `role="status"`. **Vazio:** `Notice` info. **Erro:** `Notice` danger com "Tentar de novo".
- Semana ou mês sem preço não aparecem; nada de "R$ 0,00" ou traço.
- Cartões: 1 coluna no celular, 2 a partir de 640px, 3 a partir de 1024px.

## Página da moto
**Objetivo:** ver se há moto nas datas e quanto custa, e enviar o pedido em menos de um minuto.

**Ordem em 360px:** voltar, foto, cartão de reserva (nome, preços, datas, resumo, nome e WhatsApp, privacidade, botão) e texto de apoio. A partir de 768px, foto e texto à esquerda e cartão de reserva à direita. A ajuda das datas diz o limite, porque o iPhone não respeita `min` e `max`.

### Estados
O resumo fala das datas; o que resulta do envio aparece logo acima do botão, onde a pessoa está olhando.

| Estado | O que aparece | Botão |
|---|---|---|
| Sem datas | "Total / Escolha retirada e devolução." | ativo; ao tocar, erro nos campos |
| Consultando | Total das datas novas na hora, com "Conferindo se há moto livre…" abaixo | desabilitado |
| Disponível | Dias, total e composição | ativo |
| Período inválido | Erro no campo com o limite descumprido; resumo volta a "sem datas" | ativo; ao tocar, foco no primeiro erro |
| Indisponível | `Notice` warning no resumo, com "Ver outras motos" | desabilitado até trocar as datas |
| Falha ou 10 s na consulta | `Notice` danger no resumo, com "Tentar de novo" | desabilitado |
| Nome ou WhatsApp inválido | Erro no campo, texto digitado mantido | ativo |
| Enviando | Campos em `readOnly` | `pendingLabel="Enviando…"` |
| Falha ou 10 s no envio | `Notice` danger acima do botão; não afirmar que o pedido falhou, pois a resposta pode ter se perdido | o próprio botão vira "Tentar de novo" |
| Indisponível no envio | `Notice` warning no resumo, que recebe o foco; nome e WhatsApp mantidos | desabilitado |
| Preço mudou | Resumo com o total novo e `Notice` warning acima do botão, com novo e antigo | "Aceitar R$ 325,00 e enviar" |
| Limite de pedidos | `Notice` warning acima do botão, com quando tentar de novo | ativo, para permitir corrigir o número |
| Confirmado | Troca o formulário | "Fazer outro pedido" (`secondary`) |
| Retomado ao recarregar | Igual ao confirmado, sem mover o foco e sem a linha do WhatsApp se ela não foi guardada | igual |
| Moto não encontrada | Título e link para o catálogo | "Ver as motos" |

**Confirmado:** título "Pedido enviado", código em destaque, `Notice` warning "A moto ainda não está reservada", `DataList` (moto, retirada, devolução, total, WhatsApp) e "Fazer outro pedido". Sem confete nem verde de sucesso: a reserva ainda depende da equipe, e parecer concluída enganaria.

### Microinterações e foco
- Datas válidas calculam sozinhas, sem botão. O resumo mantém a altura para a tela não pular.
- Resumo em uma região `aria-live="polite"` que já existe ao abrir. Dentro dela, `Notice` sem `role`. Acima do botão, `role="alert"`.
- Erro do campo surge ao sair dele ou enviar, e some assim que é corrigido.
- No envio o foco fica no botão. Confirmado, vai para o título (`tabIndex={-1}`) e a tela rola até ele. Em "Fazer outro pedido", vai para Retirada.
- Movimento só em girar, pulsar e mudar cor (150 ms); girar e pulsar param com movimento reduzido.

## Para o frontend
- Moto sem foto usa `MotorcycleArt` no lugar dela.
- `noValidate` no formulário, para mostrar nossos erros. O botão só ativa após a hidratação: um envio nativo poria nome e WhatsApp na URL.
