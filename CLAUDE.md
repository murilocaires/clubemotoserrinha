# Clube Locadora de Motos

Plataforma web de clube/locação de motos: site público, área do cliente e painel administrativo.
Idioma do produto, da documentação e dos commits: português do Brasil. Identificadores no código: inglês.

Estado atual e próximo passo: @docs/estado.md

## Mapa do repositório

| Caminho                                    | Conteúdo                                                  | Dono                |
| ------------------------------------------ | --------------------------------------------------------- | ------------------- |
| `apps/web`                                 | Next.js (App Router): site, `/app` (cliente), `/admin`    | frontend            |
| `apps/web/src/components/ui`, `src/styles` | Design system                                             | designer            |
| `apps/web/src/content`                     | Textos da interface e do site                             | copywriter          |
| `apps/api`                                 | Fastify: módulos por domínio                              | backend             |
| `packages/contracts`                       | Schemas Zod compartilhados (única fonte dos tipos da API) | arquiteto           |
| `packages/db`                              | Prisma: schema, migrações, seed                           | backend             |
| `e2e`                                      | Playwright                                                | qa                  |
| `infra`, `.github`                         | Docker, proxy, CI, deploy                                 | devops              |
| `docs`                                     | Regras de negócio, specs, decisões, design, operação      | produto / arquiteto |

A api roda TypeScript direto no Node, sem compilar: importe com extensão `.ts` e use só sintaxe apagável (sem `enum` nem propriedade no construtor).

## Comandos

- `pnpm dev`: sobe web e api
- `pnpm check`: lint + tipos + testes unitários e de integração. É o portão de qualidade
- `pnpm test:e2e`: Playwright em celular e desktop, sobre `pnpm build` e banco com seed
- `pnpm db:migrate`, `pnpm db:seed`: banco local
- `pnpm admin:create <email> "<nome>"`: cria a conta do painel ou redefine a senha
- `pnpm admin:disable <email>`: tira o acesso de quem saiu da equipe
- `node --test .claude/tests/*.test.mjs`: testa a própria configuração dos agentes

## Como trabalhar

- Entrega que envolve mais de uma área (API, tela, banco, texto): siga a skill `entregar`.
- Correção pequena e localizada: faça direto, sem montar equipe, e rode `pnpm check`.
- Regra de negócio vive em `docs/produto/regras-de-negocio.md`, como Decidida (pelo dono) ou Proposta (nossa). Faltou regra? Registre uma Proposta com o motivo, isole no código e siga.
- O visual (estrutura das telas, cores, tipografia, fotos e tom) segue o site de referência de perto, por decisão do dono (RN-03): `docs/design/identidade.md`. Cálculo e função dele não são regra: valem os de `docs/produto`.
- Decisão técnica difícil de reverter vira ADR curto em `docs/decisoes/`.
- As versões da stack estão em `docs/decisoes/0001-stack.md`. Não troque versão maior sem novo ADR. Várias são posteriores ao seu treinamento: consulte a documentação da versão instalada antes de usar API de que não tenha certeza.

## Invariantes

1. Toda entrada externa é validada com Zod na borda; tipos da API vêm de `packages/contracts`, nunca redigitados.
2. Autorização é verificada na API em cada rota, incluindo a posse do registro (cliente A nunca lê dados do cliente B). Esconder botão não é autorização.
3. Dinheiro é inteiro em centavos. Datas são gravadas em UTC e exibidas em `America/Bahia`; retirada e devolução são datas de calendário, sem hora.
4. Disponibilidade de moto e cobrança são garantidas por transação e restrição no banco, não só por checagem na aplicação.
5. CPF, CNH, endereço e comprovantes nunca vão para log, URL, analytics, seed ou mensagem de erro.
6. Segredos só em variável de ambiente; `.env.example` lista nomes, sem valores.
7. Cada tela funciona a partir de 360px, com teclado, e trata carregando, vazio, erro e sucesso.

## Autorização permanente do dono (31/12/2026)

Commit, push de ramo, pull request, correções, revisões e merge na `main` são feitos sem perguntar. O merge exige CI verde e revisão sem achado bloqueante. Nunca push direto na `main`.

## O que exige decisão humana

Deploy em produção, migração que apaga dados, contratação de serviço pago, credenciais reais, texto jurídico final, mudança em regra Decidida e publicação de preço ou condição comercial não confirmada. No restante, decida, registre e siga.

## Pronto significa

Critérios de aceite da spec atendidos, `pnpm check` verde com a saída vista, fluxo exercitado de verdade (não só testado por unidade), sem achado bloqueante dos revisores e `docs/estado.md` atualizado. Se algo não foi verificado, diga.
