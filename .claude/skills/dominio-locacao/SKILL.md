---
name: dominio-locacao
description: Conhecimento do domínio de locação de motos, com período, preço por pacotes, disponibilidade, estados da reserva e concorrência. Use ao especificar, modelar, implementar ou testar reserva, preço, agenda ou frota.
---
# Domínio de locação

Regras e status: `docs/produto/regras-de-negocio.md`. Aqui está **como** implementar bem. Se os dois divergirem, vale o documento de regras.

## Vocabulário no código
modelo `BikeModel`, unidade `Bike`, reserva `Booking`, cliente `Customer`, tabela de preço `RateCard`. Use estes nomes em banco, contrato e código.

## Período
Datas de calendário, sem hora, no intervalo `[retirada, devolução)`. "Hoje" é calculado no servidor em `America/Bahia`. Converter data de calendário por `new Date("AAAA-MM-DD")` e fuso local é o erro clássico: o dia anda para trás.

## Preço (RP-02)
Uma função pura em `packages/contracts`, usada para estimar na web e decidir na API. Sempre inteiro em centavos.
Combinação mais barata de pacotes que **cobre** os dias pedidos:

    custo[0] = 0
    custo[d] = min(custo[max(0, d-1)] + diaria,
                   custo[max(0, d-7)] + semana,
                   custo[max(0, d-30)] + mes)

Propriedades que o teste deve provar para todo d de 1 a 365: mais dias nunca custa menos; o total nunca passa de `d * diaria`; a composição devolvida soma o total. Guarde também a composição, para explicar o valor à pessoa.
Exemplo com 8500/50000/175000: 6 dias = 50000; 7 = 50000; 8 = 58500; 29 = 175000.

## Disponibilidade
Quem garante é o banco. A checagem na aplicação serve só para mensagem melhor. Na migração:

    CREATE EXTENSION IF NOT EXISTS btree_gist;
    ALTER TABLE "Booking" ADD CONSTRAINT booking_sem_sobreposicao
      EXCLUDE USING gist ("bikeId" WITH =, daterange("startDate", "endDate", '[)') WITH &&)
      WHERE (status IN ('CONFIRMED', 'ACTIVE'));

Violação `23P01` vira 409 "Esta moto já está reservada nesse período". Manutenção também ocupa a agenda da unidade. O modelo está disponível se há ao menos uma unidade livre; a unidade é escolhida na confirmação.

## Estados

| De | Para | Quem |
|---|---|---|
| PENDING | CONFIRMED, DECLINED | admin |
| PENDING, CONFIRMED | CANCELLED | admin (cliente: a definir) |
| CONFIRMED | ACTIVE | admin, na retirada |
| ACTIVE | COMPLETED | admin, na devolução |

Transição é `UPDATE ... WHERE id = ? AND status = ?` dentro de transação, junto com a auditoria. Zero linhas afetadas é 409: alguém agiu antes. Devolução atrasada precisa aparecer como atraso no painel, porque a próxima reserva depende dela.

## Solicitação pública
Sem conta, com limite de taxa e chave de idempotência. O preço é recalculado no servidor. O código público é aleatório, nunca sequencial, e sozinho não revela nome nem telefone.
