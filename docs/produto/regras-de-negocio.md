# Regras de negócio

**Status de cada item**
- **Decidida:** dita pelo dono do projeto. Não muda sem ele.
- **Proposta:** escolha da equipe. Pode ser implementada, desde que isolada em um só lugar e fácil de trocar. O dono confirma antes da produção.

O site de referência (`docs/referencia/analise.md`) é só uma ideia base. Cálculo, função e preço que existem lá **não são regra** e não servem de justificativa. O visual, sim, segue o de lá (RN-03).

## Decididas
| Id | Regra |
|---|---|
| RN-01 | O produto é uma locadora de motos com site, área do cliente e área do administrador. |
| RN-02 | Tudo é responsivo, inclusive as áreas do cliente e do administrador. |
| RN-03 | O visual deve ser bem parecido com o do site de referência, com as fotos de lá. Cálculo e função não vêm dele: são os deste documento. |
| RN-04 | Hospedagem na Hostinger. |
| RN-05 | As motos e os preços reais são cadastrados pelo cliente final no painel. O sistema nasce só com exemplos. |
| RN-06 | Cada moto tem valor padrão de dia, semana e mês, e o total do período é calculado a partir deles. |

## Propostas
| Id | Proposta | Motivo |
|---|---|---|
| RP-01 | Período em dias corridos, com o dia de devolução livre para nova retirada: `[retirada, devolução)`. | Evita dia perdido entre locações |
| RP-02 | O cálculo da RN-06 usa a combinação mais barata que cubra o período. Diária é obrigatória; semana e mês são opcionais e, se faltarem, não entram na conta. | Alugar por menos tempo nunca pode custar mais. A referência tem esse defeito |
| RP-03 | Modelo (catálogo, preço, fotos) separado de unidade (placa, situação). | Uma locadora tem várias motos iguais |
| RP-04 | Visitante solicita com nome e WhatsApp, sem criar conta. | Menos atrito para quem aluga |
| RP-05 | Solicitação não bloqueia a moto; a confirmação da equipe bloqueia, com checagem no banco. | Impede dupla locação |
| RP-06 | Estados da reserva: pendente, confirmada, em andamento, concluída, recusada, cancelada. | Conjunto mínimo para operar |
| RP-07 | Área do cliente, primeira versão: acompanhar reserva atual, ver histórico e editar seus dados. | Menor conjunto útil |
| RP-08 | Painel, primeira versão: solicitações, agenda, frota e clientes, abrindo no que precisa de ação hoje. | É o trabalho diário da equipe |
| RP-09 | Pagamento online, caução e contrato digital ficam para depois. | Reduz risco da primeira versão |
| RP-10 | Pedido pelo site: de 1 a 90 dias, com retirada de hoje até 60 dias à frente, em `America/Bahia`. | Atende urgência e uso mensal; acima disso preço e frota mudam e convém conversar |
| RP-11 | O modelo está disponível se ao menos uma mesma unidade está livre em todo o período. Reserva confirmada ou em andamento ocupa a unidade; em manutenção ou inativa, ela não conta para data nenhuma. | Evita prometer troca de moto no meio da locação ou moto sem previsão de volta |
| RP-12 | O pedido guarda o total e a composição vistos no envio. Se o preço mudou desde a simulação, a pessoa aceita o novo antes de registrar. | Ninguém é surpreendido no valor; mudança de tabela não altera pedido feito |
| RP-13 | Repetir o mesmo envio devolve o mesmo pedido. Limites em 24 h: 5 pedidos por WhatsApp e 60 por IP. | Internet ruim gera toque repetido. O limite por IP é folgado porque operadoras móveis dividem um IP entre muitos clientes |
| RP-14 | Nome e WhatsApp do pedido servem só para a equipe responder a ele, sem divulgação. Se não virar locação, são apagados 90 dias após a data de retirada pedida. O site avisa a finalidade e o prazo, sem caixa de aceite. | Necessidade e finalidade (LGPD). O contato responde a um pedido da própria pessoa. O dono delegou o texto à equipe: está em `/privacidade` |
| RP-15 | O código do pedido é aleatório e serve de referência na conversa com a equipe; não abre consulta pública. | Código pode ser repassado ou adivinhado; não deve expor dado |
| RP-16 | A equipe entra com e-mail e senha. A sessão vale 7 dias e termina ao sair ou ao redefinir a senha. | Uso diário no celular sem digitar senha toda hora |
| RP-17 | Todo administrador pode tudo no painel. O atendente, só o que diz a RP-32. | Separa quem decide de quem atende |
| RP-18 | A equipe pode confirmar enquanto o período não terminou, entregar entre o dia da retirada e a véspera da devolução, e receber a qualquer momento. Devolver antes libera a moto; o valor não muda sozinho. | Reflete o balcão. Acerto de valor é conversa com o cliente até existir pagamento |
| RP-19 | Moto não devolvida no prazo continua ocupada até voltar: não é oferecida para período que comece até hoje, e a unidade só tem uma locação em andamento. | Não se entrega moto que está na rua |
| RP-20 | Moto com reserva confirmada ou em andamento não pode ser inativada. Pode entrar em manutenção a qualquer momento, mas não é entregue enquanto estiver nela: a equipe troca a moto da reserva. | Quebra não avisa; reserva feita não pode sumir |
| RP-21 | Modelo com algum pedido não é excluído, só sai do site. | Preserva o histórico |
| RP-22 | O cliente cria a conta com nome, WhatsApp, e-mail e senha de ao menos 8 caracteres. A conta é opcional para pedir. | Sem serviço pago de envio; mantém o pedido rápido (RP-04) |
| RP-23 | A conta mostra só os pedidos feitos com ela, ou ligados a ela por quem acabou de pedir. Ter o mesmo WhatsApp não basta. | O número digitado não prova quem é a pessoa |
| RP-24 | O cliente cancela sozinho o pedido ainda sem resposta. Depois de confirmado, fala com a equipe. | Libera a equipe sem mexer em moto já separada |
| RP-25 | Quem esqueceu a senha pede à equipe, que gera pelo pedido ou pelo e-mail da conta e envia ao WhatsApp da conta um link de uso único, válido por 24 horas. Mudar esse WhatsApp exige a senha. | Recupera o acesso sem serviço de e-mail |
| RP-26 | Nome e WhatsApp de locação concluída são apagados 5 anos depois da devolução registrada. | Prazo do Código de Defesa do Consumidor para reclamar de dano; depois disso não há motivo para guardar |
| RP-27 | O cliente exclui a própria conta, com a senha, se não tiver pedido em aberto. Somem nome, e-mail, WhatsApp e senha da conta e o contato dos pedidos que não viraram locação. | Direito de eliminação (LGPD) sem depender da equipe |
| RP-28 | A pedido da pessoa, a equipe corrige o contato de um pedido ou o apaga, se ele não virou locação e está encerrado. O histórico registra quem fez, sem o dado. | Direitos da LGPD para quem não tem conta |
| RP-29 | Pedido sem resposta cujo período passou aparece como "Prazo encerrado", só em "Todos", e não conta como novo. | Pedido velho não pode esconder o que espera resposta |
| RP-30 | A equipe muda as datas de pedido sem resposta, reserva confirmada ou locação em andamento (nesta, só a devolução). O total é refeito para o período inteiro com os preços guardados no pedido. Se a moto não estiver livre, a reserva que ainda não saiu passa para outra igual; a que está na rua é recusada, com a data e o código do pedido que vem depois. | Prorrogar é a mudança mais comum. Refazer o período inteiro nunca cobra mais do que alugar tudo de uma vez (RP-02) |
| RP-31 | Locação feita na loja ou por telefone é registrada pela equipe e já nasce confirmada, com a moto. Vale também para modelo fora do site, até 365 dias de antecedência e de duração. | Sem ela a agenda ficaria incompleta e o site ofereceria moto já alugada |
| RP-32 | Dois papéis: o administrador faz tudo; o atendente cuida de pedidos, agenda e clientes, sem frota, preços, equipe nem histórico. O administrador dá e tira acesso confirmando a própria senha, e a pessoa cria a senha dela por um link de uso único, válido por 24 horas. Ninguém muda o próprio acesso. | Cada um com o seu acesso, sem senha compartilhada, e a loja nunca fica sem administrador |
| RP-33 | Com o painel aberto, pedido novo do site aparece na tela em até 20 segundos, com som para quem ligar. | Aviso sem serviço pago. Com o painel fechado não há aviso, e com a aba escondida o navegador pode atrasar até cerca de 1 minuto |

## Perguntas ao dono
| Id | Pergunta |
|---|---|
| PA-01 | O que o cliente precisa resolver sozinho na área dele? |
| PA-04 | Pagamento online, caução ou contrato digital entram na primeira versão? |
| PA-05 | Endereço, horários, WhatsApp, documentos exigidos, idade mínima, seguro. Nunca publicar valor inventado |
| PA-06 | Aceita locação de 1 dia e retirada no mesmo dia? Os limites de 90 dias e 60 dias de antecedência servem? (RP-10) |
| PA-07 | Guardar o contato de quem não alugou por 90 dias, e o de quem alugou por 5 anos, serve? (RP-14, RP-26) Qual a razão social e o CNPJ para o texto de privacidade? |
