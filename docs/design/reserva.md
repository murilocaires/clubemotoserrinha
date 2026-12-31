# Reserva pelo site (F1)

Spec: `docs/specs/001-reserva.md`. Textos citados aqui são provisórios; os finais vivem em `apps/web/src/content`.
São duas telas: home e página da moto. Simular, pedir e ver a confirmação acontecem no mesmo endereço, `/motos/[slug]`.

## Home
**Objetivo:** escolher uma moto e abrir a página dela em um toque.
**Ação principal:** tocar em um cartão ("Ver datas e total"). Sem botão limão: escolher a moto já é a ação.

| Largura | Ordem e mudança |
|---|---|
| 360 | Cabeçalho, `Hero` (título, uma frase, desenho apoiado no fim da faixa), "Escolha sua moto", um `BikeCard` por linha |
| 768 | Texto e desenho lado a lado; cartões em 2 colunas |
| 1280 | Conteúdo em até 1024px; cartões em 3 colunas |

- **Carregando:** a faixa aparece logo; no lugar dos cartões, o texto de carregamento com `role="status"`.
- **Vazio:** `Notice` info no lugar da lista. **Erro:** `Notice` danger com "Tentar de novo".
- Semana ou mês sem preço não aparecem; nada de "R$ 0,00" ou traço.

## Página da moto
**Objetivo:** ver se há moto nas datas e quanto custa, e enviar o pedido em menos de um minuto.
**Ação principal:** "Enviar pedido", único elemento limão fora do desenho.

**Ordem em 360px**
1. `Hero`: link "Todas as motos", nome, `RateList` e desenho ou foto.
2. "Quando você precisa?": retirada e devolução lado a lado, vazias. A ajuda diz o limite ("De hoje até 09/05"), porque o iPhone não respeita `min` e `max`.
3. Resumo: `PriceSummary`, ou `Notice` no mesmo lugar.
4. "Para quem é o pedido?": nome e WhatsApp, sempre visíveis.
5. Resultado do envio, se houver; aviso de privacidade; botão de largura total. Sem barra fixa: ela cobre conteúdo e o teclado.

**768px:** duas colunas, `md:grid-cols-[3fr_2fr]`. Resumo à direita, fixo ao rolar (`md:sticky md:top-6 md:row-span-2 md:self-start`), entre datas e contato no HTML para manter a ordem de leitura. Botão na largura do texto. **1280px:** igual, em até 1024px, com título maior.

### Estados
O resumo fala das datas; o que resulta do envio aparece logo acima do botão, onde a pessoa está olhando.

| Estado | O que aparece | Botão |
|---|---|---|
| Sem datas | `PriceSummary` "Total / Escolha retirada e devolução." | ativo; ao tocar, erro nos campos |
| Calculando | `PriceSummary loading`; nunca o total antigo com datas novas | desabilitado |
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
| Moto não encontrada | Título e link para a home | "Ver as motos" |

**Confirmado:** título "Pedido enviado", código em destaque, `Notice` warning "A moto ainda não está reservada", `DataList` (moto, retirada, devolução, total, WhatsApp) e "Fazer outro pedido". Largura até `max-w-xl`. Sem confete nem verde de sucesso: a reserva ainda depende da equipe, e parecer concluída enganaria.

### Microinterações e foco
- Datas válidas calculam sozinhas, sem botão. O resumo mantém a altura para a tela não pular.
- Resumo em uma região `aria-live="polite"` que já existe ao abrir. Dentro dela, `Notice` sem `role`. Acima do botão, `role="alert"`.
- Erro do campo surge ao sair dele ou enviar, e some assim que é corrigido.
- No envio o foco fica no botão. Confirmado, vai para o título (`tabIndex={-1}`) e a tela rola até ele. Em "Fazer outro pedido", vai para Retirada.
- Movimento só em girar, pulsar e mudar cor (150 ms); girar e pulsar param com movimento reduzido.

## Sem foto
`MotorcycleArt` é um desenho próprio de moto genérica nas cores da marca. Aparece uma vez por tela, na faixa; repeti-lo em cada cartão faria motos diferentes parecerem iguais. Sem foto, o cartão é tipográfico.
Na F2, `Hero` e `BikeCard` recebem `photo` (`next/image` com `fill`, `sizes` e `alt`) em um quadro 16:10. Se só parte das motos tiver foto, os cartões sem foto ficam mais baixos no celular; é aceitável até o cadastro completar.

## Para o frontend
- `Hero` vai de borda a borda: o `main` do layout perde largura máxima e espaçamento, que passam para cada seção (`mx-auto max-w-5xl px-4 py-6 md:py-10`).
- Datas em `grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-4`: empilham sozinhas com zoom.
- Use `noValidate` no formulário para mostrar nossos erros, não os do navegador.
