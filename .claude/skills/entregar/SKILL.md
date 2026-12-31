---
name: entregar
description: Leva uma funcionalidade do pedido à versão pronta, coordenando produto, arquiteto, designer, copywriter, frontend, backend, qa, seguranca, performance e revisor. Use quando a entrega envolver mais de uma área, ou para executar uma fase do roadmap.
argument-hint: "[funcionalidade ou fase, ex.: F1]"
---
# Entregar

Pedido: $ARGUMENTS

Roda na sessão principal, que é quem coordena. Se o pedido estiver vazio, use o próximo passo de `docs/estado.md`.

## 0. Dimensione

| Tamanho | Exemplo | Caminho |
|---|---|---|
| Pequeno | texto, ajuste visual, defeito localizado | Faça direto e use `verificar`. Pare aqui |
| Médio | tela sobre API existente, rota nova | Spec curta, um construtor, `qa` e `revisor` |
| Grande | fase do roadmap, fluxo completo | Todas as etapas |

Uma fase vira fatias verticais que funcionam sozinhas. Entregue uma fatia por vez, na ordem de maior risco.

## 1. Entender
`produto` escreve a spec. Leia e corte o que sobrar. Pergunta ao dono só se a resposta mudar o que será construído agora; do contrário siga com a Proposta.

## 2. Preparar
Em paralelo: `arquiteto` (contratos, dados, tarefas) e `designer` (fluxo e estados). Depois `copywriter`. Resolva divergências antes de construir: contrato instável é a maior causa de retrabalho.

## 3. Construir
Em paralelo quando os arquivos não se cruzam: `backend`, `frontend`, `devops`. Cada agente só escreve na própria área, e um hook garante isso. Integre você: rode migração, seed, web e api juntos e percorra o fluxo.

## 4. Revisar
Em paralelo, no mesmo turno, sem contar a eles sua opinião:
- sempre: `qa` e `revisor`
- `seguranca`: login, permissão, dado pessoal, upload, rota ou dependência nova
- `performance`: página pública, listagem ou consulta nova
- `designer` em modo revisão: tela nova

## 5. Corrigir
Confirme cada achado bloqueante e mande ao dono da área, de preferência continuando o mesmo agente. Repita só a revisão afetada. Após **duas rodadas** sem resolver, pare de insistir: reveja a abordagem com o `arquiteto` ou leve o impasse à pessoa.

## 6. Fechar
Rode a skill `verificar`, preencha "Evidências" na spec, atualize `docs/estado.md` e o roadmap, e faça commit em português no formato `tipo(área): resumo`, em um ramo próprio. Depois, sem perguntar: push, pull request, CI verde e merge na `main`. CI vermelho se corrige; não se contorna.

## Como passar a tarefa
O agente não vê esta conversa. Todo pedido leva:
- objetivo em uma frase e caminho da spec
- arquivos que pode tocar e o que outro agente está fazendo ao mesmo tempo
- decisões já tomadas e caminhos descartados
- como saber que terminou

Não cole arquivo que ele pode ler, nem peça "todas as boas práticas".
