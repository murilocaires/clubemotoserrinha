# Regras de negócio

**Status de cada item**
- **Decidida:** dita pelo dono do projeto. Não muda sem ele.
- **Proposta:** escolha da equipe. Pode ser implementada, desde que isolada em um só lugar e fácil de trocar. O dono confirma antes da produção.

O site de referência (`docs/referencia/analise.md`) é só uma ideia base. Cálculo, função, texto, preço ou tela que existe lá **não é regra** e não serve de justificativa.

## Decididas
| Id | Regra |
|---|---|
| RN-01 | O produto é uma locadora de motos com site, área do cliente e área do administrador. |
| RN-02 | Tudo é responsivo, inclusive as áreas do cliente e do administrador. |
| RN-03 | A versão final deve ser mais concisa e coesa que a referência, não uma cópia. |
| RN-04 | Hospedagem na Hostinger. |

## Propostas
| Id | Proposta | Motivo |
|---|---|---|
| RP-01 | Período em dias corridos, com o dia de devolução livre para nova retirada: `[retirada, devolução)`. | Evita dia perdido entre locações |
| RP-02 | Preços por diária, semana e mês; cobra-se sempre a combinação mais barata que cubra o período. | Alugar por menos tempo nunca pode custar mais. A referência tem esse defeito |
| RP-03 | Modelo (catálogo, preço, fotos) separado de unidade (placa, situação). | Uma locadora tem várias motos iguais |
| RP-04 | Visitante solicita com nome e WhatsApp, sem criar conta. | Menos atrito para quem aluga |
| RP-05 | Solicitação não bloqueia a moto; a confirmação da equipe bloqueia, com checagem no banco. | Impede dupla locação |
| RP-06 | Estados da reserva: pendente, confirmada, em andamento, concluída, recusada, cancelada. | Conjunto mínimo para operar |
| RP-07 | Área do cliente, primeira versão: acompanhar reserva atual, ver histórico e editar seus dados. | Menor conjunto útil |
| RP-08 | Painel, primeira versão: solicitações, agenda, frota e clientes, abrindo no que precisa de ação hoje. | É o trabalho diário da equipe |
| RP-09 | Pagamento online, caução e contrato digital ficam para depois. | Reduz risco da primeira versão |

## Perguntas ao dono
| Id | Pergunta |
|---|---|
| PA-01 | O que o cliente precisa resolver sozinho na área dele? |
| PA-02 | Preços reais e forma de cobrança (RP-02 serve?) |
| PA-03 | Quantas motos, quais modelos, há mais de uma por modelo? |
| PA-04 | Pagamento online, caução ou contrato digital entram na primeira versão? |
| PA-05 | Endereço, horários, WhatsApp, documentos exigidos, idade mínima, seguro. Nunca publicar valor inventado |
