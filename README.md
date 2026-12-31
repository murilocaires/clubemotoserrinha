# Clube Locadora de Motos

Plataforma web de locação de motos: site, área do cliente e administração. Node, Fastify, Next.js, TypeScript, Tailwind, Zod, Prisma e PostgreSQL.

## Rodar na sua máquina

Precisa de Node 24 (mínimo 22.18), pnpm 10 e Docker.

```bash
pnpm install
```

```bash
docker compose up -d --wait
```

```bash
pnpm db:migrate
```

```bash
pnpm db:seed
pnpm admin:create voce@exemplo.com "Seu nome"   # conta do painel em /admin; repetir redefine a senha
```

```bash
pnpm dev
```

Site em http://localhost:3000 e api em http://localhost:3333/health. Motos e preços do seed são fictícios.

## Testar sem instalar nada

O GitHub sobe uma demonstração com dados fictícios e abre o site no navegador:
[criar a demonstração](https://codespaces.new/murilocaires/clubemotoserrinha?quickstart=1). O terminal mostra o endereço e as contas de teste. Ao terminar, pare ou apague em https://github.com/codespaces.

## Trabalhar com os agentes

Abra o Claude Code nesta pasta e peça em português, ou use os comandos:

| Comando                                          | Para quê                                        |
| ------------------------------------------------ | ----------------------------------------------- |
| `/entregar F1`                                   | Executa uma fase ou funcionalidade com a equipe |
| `/verificar`                                     | Confere se a mudança está pronta                |
| `/auditoria-seguranca`, `/auditoria-performance` | Auditorias avulsas                              |
| `/deploy-hostinger homologacao`                  | Publicação, só quando você chamar               |

Também dá para abrir direto no papel de coordenador: `claude --agent orquestrador`.

## Onde está cada coisa

- `CLAUDE.md`: guia que todo agente recebe
- `.claude/agents`: a equipe
- `.claude/skills`: procedimentos e conhecimento
- `.claude/rules`: regras que carregam conforme a pasta editada
- `.claude/hooks`: travas automáticas, testadas em `.claude/tests`
- `docs/produto/regras-de-negocio.md`: o que está decidido, proposto e pendente
- `docs/roadmap.md` e `docs/estado.md`: plano e situação atual
