# 001 Reserva pelo site

**Problema e usuário:** quem precisa de moto para trabalhar quer saber, pelo celular e com internet ruim, se há moto nas datas e quanto custa, e pedir sem criar conta.
**Fluxo:** a home e o catálogo levam à moto, com ou sem datas; a página da moto simula, recebe o pedido e, no mesmo lugar, mostra a confirmação. Campos: retirada, devolução, nome e WhatsApp.
**Regras aplicadas:** RN-02, RN-03, RP-01 a RP-05, RP-10 a RP-15.
**Fora do escopo:** pagamento, login, painel, envio automático de mensagem, consulta ou cancelamento do pedido pelo site, endereço, telefone e horário da loja (PA-05).
**Dados pessoais:** nome e WhatsApp, só para a equipe responder ao pedido (guarda: RP-14). IP, só para limitar abuso, por até 24 h.
**Limite da entrega:** sem o painel (F2) a equipe não vê os pedidos; não abrir ao público antes dele.

## Critérios de aceite
Exemplos: Moto Exemplo 110 (diária R$ 60,00, semana R$ 350,00, mês R$ 1.200,00), hoje = 10/03/2027.

- [x] CA-1 **Lista.** Dado que há motos ativas, quando abro o catálogo (`/motos`; a home mostra as três primeiras), então vejo nome e os três preços de cada uma e chego à página dela em um toque. Sem moto ativa, leio que não há motos no momento.
- [x] CA-2 **Preço.** Dada retirada em 10/03, quando escolho a devolução, então vejo dias, total e composição:

  | Devolução | Dias | Composição | Total |
  |---|---|---|---|
  | 15/03 | 5 | 5 diárias | R$ 300,00 |
  | 16/03 | 6 | 1 semana | R$ 350,00 |
  | 18/03 | 8 | 1 semana + 1 diária | R$ 410,00 |
  | 03/04 | 24 | 1 mês | R$ 1.200,00 |

- [x] CA-3 **Datas.** Dado que são 22h30 de 10/03 em Serrinha, então a retirada vai de 10/03 a 09/05. Retirada em 09/03 ou 10/05, devolução no dia da retirada ou período de 91 dias mostram, junto ao campo, o limite descumprido, e o pedido não é enviado.
- [x] CA-4 **Disponibilidade.** Dado um modelo com 2 unidades, quando uma está reservada de 10/03 a 15/03, então ele segue disponível; com as duas reservadas, 12/03 a 16/03 fica indisponível e 15/03 a 18/03, disponível. Indisponível, posso trocar as datas ou ver outras motos, mas não enviar.
- [x] CA-5 **Envio.** Dados válidos, quando envio, então vejo código, moto, datas, total, o WhatsApp digitado e o aviso de que a moto só fica reservada após a equipe confirmar. Nenhum prazo de resposta é prometido.
- [x] CA-6 **Depois de enviar.** Quando recarrego a página na mesma aba, então ainda vejo código, moto, datas e total, e posso começar outro pedido.
- [x] CA-7 **Campos.** Quando envio sem nome ou com WhatsApp que não seja celular com DDD, então o erro aparece no campo e nada digitado se perde. `(75) 90000-0000` e `+55 75 90000-0000` são aceitos.
- [x] CA-8 **Mudou antes do envio.** Dado que simulei R$ 300,00, quando envio e a moto ficou indisponível, então nada é registrado, sou avisado e mantenho nome e WhatsApp. Se o total passou a R$ 325,00, vejo o novo valor e só registro se aceitar.
- [x] CA-9 **Disputa.** Dada uma única unidade livre, quando duas pessoas pedem as mesmas datas, então ambos os pedidos são registrados, com códigos diferentes (RP-05).
- [x] CA-10 **Rede.** Quando uma consulta ou envio falha ou passa de 10 s, então vejo o erro e "Tentar de novo", com os dados preservados; nunca espera sem fim.
- [x] CA-11 **Repetição.** Dado que o pedido foi registrado mas a resposta se perdeu, quando toco de novo sem mudar os dados, então recebo o mesmo código e existe um só pedido, mesmo que a moto já esteja indisponível.
- [x] CA-12 **Abuso.** Dado um WhatsApp com 5 pedidos em 24 h, quando envio o sexto, então ele não é registrado e leio quando posso tentar de novo, sem ver dado dos anteriores.
- [x] CA-13 **Acesso.** Dado um código de pedido, quando um visitante tenta consultá-lo, então não obtém nome, WhatsApp nem qualquer dado do pedido. Moto inexistente ou inativa mostra "Moto não encontrada" e o caminho para o catálogo.
- [x] CA-14 **Privacidade.** Antes de enviar, leio junto ao botão para que servem nome e WhatsApp e por quanto tempo ficam guardados.
- [x] CA-15 **Uso.** Em 360px, sem rolagem lateral nem conteúdo coberto, e também só com teclado, concluo do catálogo à confirmação.

## Plano técnico (arquiteto)

### Contratos (`packages/contracts`, prontos)
Todas as rotas são `public`. Todo erro usa `errorSchema`, salvo onde indicado.

| Rota da api | Entrada | Saída | Erros |
|---|---|---|---|
| `GET /bike-models` | `listBikeModelsQuerySchema` | 200 `listBikeModelsSchema` | 400 |
| `GET /bike-models/:slug` | `bikeModelParamsSchema` | 200 `bikeModelSchema` | 400, 404 |
| `GET /bike-models/:slug/availability` | o mesmo + query `rentalPeriodSchema` | 200 `availabilitySchema` | 400 com `fields`, 404 |
| `POST /bookings` | `createBookingSchema` | 201 `bookingReceiptSchema`, igual no reenvio | 400 com `fields`, 404, 409 `createBookingConflictSchema`, 429 com `Retry-After` |

- Preço: `quoteRental(rates, dias)`. Empate de custo: menos pacotes; depois, menos dias sobrando. Período: `todayInBahia`, `periodErrors`, `countDays`, `addDays`, `formatCalendarDate`.
- Semana e mês são `null` quando a moto não tem o pacote.
- Não existe rota de leitura de pedido (CA-13). A resposta do envio não traz nome nem telefone; a tela mostra o WhatsApp que está na memória (CA-5).

### Navegador, web e api
Navegador → `/api/...` do Next → api. Dois route handlers finos (disponibilidade e pedido) repassam só essas rotas. Sem CORS, e a api não precisa ser pública.
- Server Action foi descartada: não dá para abortar em 10 s, uma espera a outra e a publicação de nova versão invalida a aba aberta. `rewrites` também: congela `API_URL` no build e abriria todas as rotas da api.
- Prazos: navegador 10 s, handler 8 s. Falha ou estouro na api vira 502 com `errorSchema` (`INTERNAL`). O handler repassa `status`, corpo, `Content-Type` e `Retry-After`, com `Cache-Control: no-store`, e envia à api o `Content-Type` original (a api recusa o que não for JSON, o que barra formulário de outro site).

**IP real.** O proxy da borda põe o IP da conexão no fim de `X-Forwarded-For`; sem proxy, o Next preenche quando o cabeçalho falta. O handler pega **só o último valor** (o que vem antes é escrito pelo visitante) e envia à api um `X-Forwarded-For` com esse único IP. A api usa `trustProxy` do Fastify com `TRUSTED_PROXIES` (padrão `loopback`; em Docker, `loopback,uniquelocal`) e lê `request.ip`: conexão de fora dessas redes não consegue forjar o IP. Vale para **um** proxy na borda; se entrar uma CDN, rever.

### Banco
`BikeModel.weeklyCents` e `monthlyCents` passam a aceitar nulo (o `CHECK` atual já convive com isso). `Bike` ganha `@@unique([id, modelId])`. Novo `Booking`:

| Grupo | Campos |
|---|---|
| Identidade | `id`, `code` único, `idempotencyKey` uuid único, `status` (`PENDING`, `CONFIRMED`, `ACTIVE`, `COMPLETED`, `DECLINED`, `CANCELLED`) |
| Moto | `modelId`; `bikeId` opcional, com relação `[bikeId, modelId]` → `Bike [id, modelId]`: a unidade é sempre do modelo pedido |
| Período | `startDate`, `endDate` `@db.Date` |
| Contato | `customerName`, `customerPhone` (`+55...`), opcionais para poder apagar (RP-14) |
| Cópia do preço | `dailyCents`, `weeklyCents?`, `monthlyCents?`, `dailies`, `weeks`, `months`, `totalCents` |
| Abuso e tempo | `ipHash?`, `createdAt`, `updatedAt` |

Índices: `modelId`, `[customerPhone, createdAt]`, `[ipHash, createdAt]`. Relações com `onDelete: Restrict`.
Acrescentar à migração (SQL testado no PostgreSQL 16):

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_period_valid" CHECK ("endDate" > "startDate"),
  ADD CONSTRAINT "Booking_bike_assigned"
    CHECK (status NOT IN ('CONFIRMED', 'ACTIVE', 'COMPLETED') OR "bikeId" IS NOT NULL),
  ADD CONSTRAINT "Booking_quote_valid" CHECK (
    "dailyCents" > 0 AND dailies >= 0 AND weeks >= 0 AND months >= 0 AND "totalCents" > 0
    AND ("weeklyCents" IS NOT NULL OR weeks = 0)
    AND ("monthlyCents" IS NOT NULL OR months = 0)
    AND "totalCents" = dailies * "dailyCents" + weeks * COALESCE("weeklyCents", 0)
                     + months * COALESCE("monthlyCents", 0)
    AND dailies + weeks * 7 + months * 30 >= "endDate" - "startDate"
  ),
  ADD CONSTRAINT "Booking_no_overlap"
    EXCLUDE USING gist ("bikeId" WITH =, daterange("startDate", "endDate", '[)') WITH &&)
    WHERE (status IN ('CONFIRMED', 'ACTIVE'));
```

Sem `Booking_bike_assigned`, uma reserva confirmada sem unidade escaparia da exclusão (nulo nunca conflita).

**Disponibilidade** (RP-11), no Prisma, sem SQL próprio:

```ts
db.bike.findFirst({ select: { id: true }, where: { modelId, status: "AVAILABLE", bookings: { none: {
  status: { in: ["CONFIRMED", "ACTIVE"] }, startDate: { lt: end }, endDate: { gt: start },
} } } })
```

### `POST /bookings`, em uma transação e nesta ordem
1. `pg_advisory_xact_lock(1, hashtext(telefone))`: envios simultâneos do mesmo WhatsApp entram em fila; sem isso o limite e o reenvio teriam corrida.
2. Chave já existe: se slug, datas, nome, telefone e total são iguais, devolve o mesmo recibo; senão, 409 `IDEMPOTENCY_KEY_REUSED`. `UNIQUE` violada (`P2002`) em `idempotencyKey` também vira esse 409.
3. `periodErrors` com o hoje do servidor: 400 com `fields`.
4. Limites: o 5º pedido mais recente do telefone tem menos de 24 h → 429. Depois `pg_advisory_xact_lock(2, hashtext(ipHash))` e o mesmo com o 60º do IP. Sempre telefone antes de IP, para não haver impasse. A mensagem diz quando tentar, em horário de Serrinha arredondado para a hora cheia seguinte; `Retry-After` acompanha.
5. Modelo visível (mesma condição do catálogo): 404. Disponível: 409 `BIKE_UNAVAILABLE`.
6. `quoteRental` com o preço atual; total diferente do esperado: 409 `PRICE_CHANGED` com `rates`.
7. Grava com código sorteado por `crypto` sobre `BOOKING_CODE_ALPHABET`. Pedido pendente não ocupa unidade (CA-9).

**IP e limpeza.** `ipHash` é HMAC-SHA256 com `IP_HASH_SECRET` (mínimo 32 caracteres; obrigatório em produção, sorteado na partida em desenvolvimento). Em IPv6 usa-se só o prefixo /64, porque cada aparelho troca o resto à vontade. Uma tarefa em `setInterval`, na partida e a cada 5 min, apaga `ipHash` com mais de 24 h e nome e telefone de pedido `PENDING`, `DECLINED` ou `CANCELLED` com retirada há mais de 90 dias (RP-14). Os comandos são idempotentes, então mais de um processo não atrapalha.

### Telas e estados
- **Home** `/`: lista, vazio, carregando, erro. Preço nulo não aparece.
- **Moto** `/motos/[slug]`: o servidor busca a moto e calcula hoje; o formulário é o componente cliente. Slug fora de `slugSchema` ou 404 → "Moto não encontrada". Período na URL (`?retirada=&devolucao=`); nome e WhatsApp nunca vão para a URL.
- **Consulta de datas:** sem datas, inválidas, consultando, disponível, indisponível, falhou. O total aparece na hora por `quoteRental`; trocar a data aborta a consulta anterior.
- **Envio:** parado, enviando, erro no campo, indisponível (409 ou 404), preço mudou, limite, falhou, confirmado.
- **Chave:** criada no primeiro envio, mantida enquanto os dados não mudam, trocada quando mudam. Em `PRICE_CHANGED`, atualiza os preços da tela com `rates` e só reenvia, com o novo total e nova chave, após o aceite.
- **CA-6:** `sessionStorage`, uma entrada por slug, exatamente `bookingReceiptSchema`; valor que não passa no schema é ignorado. "Fazer outro pedido" apaga a entrada. A confirmação mostra só o total, sem composição, para ser igual antes e depois de recarregar; após recarregar, sem WhatsApp.

### Riscos
- Quem souber um WhatsApp pode gastar os 5 pedidos do dia dele. Aceito: sem conta não há prova de posse, e a equipe atende por conversa.
- Se a borda não repassar o IP, todos dividem os 60 pedidos: o site trava, não abre. Conferir na publicação (F4), junto do limite geral de requisições, que não existe aqui.
- Hospedagem gerenciada (opção 2 do ADR 0002) deixaria a api pública: `TRUSTED_PROXIES` não bastaria e seria preciso um segredo entre web e api.
- Resposta perdida seguida de mudança de dados gera dois pedidos. Aceito: a equipe vê ambos com o mesmo WhatsApp.
- Atraso na devolução (`ACTIVE` após `endDate`) ainda não ocupa a agenda; só existe a partir da F2, que precisa tratar.
- Códigos novos em `errorCodeSchema` não são entendidos por web antiga. Sem efeito agora (nada publicado); depois, publicar a web primeiro.
- Quem souber um WhatsApp descobre, gastando a cota, se ele pediu moto nas últimas 24 h, sem ver moto, data ou nome. Aceito pelo mesmo motivo do primeiro item.
- Pedido recusado não conta no limite, e muitos envios simultâneos deixam a api lenta (medido na auditoria: 4 s com 400 conexões). A F4 precisa de um limite próprio na borda para `POST /api/bookings`, contando recusas.
- O limite por IP agrupa IPv6 em /64; quem tem um /48 o contorna. Na F4, limitar também por /48 ou não publicar IPv6.
- Moto inexistente mostra a tela certa, mas responde HTTP 200, efeito do carregamento em fluxo. Resolver na F4, antes de abrir aos buscadores.

Sem ADR novo: nenhuma dessas escolhas é cara de reverter (os endereços `/api/...` continuam iguais se a borda passar a falar direto com a api).

## Tarefas
T1 a T4 rodam em paralelo. Até T1 terminar, T3 trabalha contra os contratos.

| Id | Agente | Tarefa | Arquivos | Depende de |
|---|---|---|---|---|
| T1 | backend | Schema, migração com o SQL acima e testes das restrições (sobreposição, datas encostadas, confirmada sem unidade, unidade de outro modelo); rotas, limites e limpeza; `HttpError` com `fields`, `rates` e `Retry-After`; `trustProxy` e as duas variáveis novas em `config.ts`; limpar `Booking` antes de `Bike` no preparo dos testes. Testes de integração: CA-3, 4, 8, 9 e 11 a 13, incluindo envios simultâneos com a mesma chave e com o mesmo telefone, IP forjado e log sem dado pessoal. No seed, um modelo sem semana e mês | `packages/db/**`, `apps/api/**` | contratos |
| T2 | devops | `TRUSTED_PROXIES` e `IP_HASH_SECRET` no exemplo de ambiente e no repasse do Turbo | `.env.example`, `turbo.json` | nada |
| T3 | frontend | Home com preço nulo (hoje quebra os tipos em `page.tsx`), página da moto, handlers, chave, `sessionStorage` e testes unitários do repasse de IP e da troca de chave | `apps/web/**`, exceto `src/content`, `src/styles` e `src/components/ui` | contratos, `docs/design`, T4 para os textos finais |
| T4 | copywriter | Textos de todos os estados acima, aviso de privacidade (CA-14) e de que a moto só fica reservada após a confirmação | `apps/web/src/content/**` | `docs/design` |
| T5 | qa | E2E em 360px e desktop: CA-1 a CA-15 pela tela. Gera telefone por teste e envia `X-Forwarded-For` próprio por execução, para não esbarrar nos limites | `e2e/**` | T1 a T4 |
| T6 | revisor, seguranca, performance, designer | Revisão. Em performance, medir o peso do Zod no pacote da página da moto | só leitura | T5 |

## Evidências
| Critério | Como foi verificado | Resultado |
|---|---|---|
| CA-1 | E2E no catálogo; manual: lista vazia | OK |
| CA-2 | E2E: 5, 6, 8 e 24 dias e moto só com diária; unidade | OK |
| CA-3 | E2E e api: limites de data; manual: virada de ano e 29/02 | OK |
| CA-4 | E2E e api: 2 unidades, datas encostadas, unidade única no período inteiro | OK |
| CA-5 | E2E e api | OK |
| CA-6 | E2E: recarregar e fazer outro pedido | OK |
| CA-7 | E2E, inclusive digitação e toque com a página ainda carregando | OK |
| CA-8 | E2E: preço que mudou e moto ocupada antes do envio | OK |
| CA-9 | Api; manual com dois navegadores | OK |
| CA-10 | E2E e unidade; manual com api travada | OK |
| CA-11 | E2E: resposta perdida, 1 pedido só | OK |
| CA-12 | Api: envios simultâneos e IP forjado; manual: 6º pedido recusado | OK |
| CA-13 | E2E: moto inexistente; auditoria: nenhuma rota lê pedido | OK |
| CA-14 | Manual; o texto ainda é rascunho (PA-07) | OK |
| CA-15 | E2E só com teclado, 360px e 1280px | OK |

Medido no build de produção, celular simulado com 4G lento e processador 4x mais lento: LCP de 0,9 a 2,0 s, CLS 0, JavaScript de 152 a 194 KB.
Não verificado: iPhone e Safari, leitor de tela, zoom de 200%, IP atrás de proxy real. As conferências manuais foram feitas antes do visual novo; as automáticas rodaram depois.
