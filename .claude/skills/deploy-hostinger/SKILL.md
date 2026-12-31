---
name: deploy-hostinger
description: Checklist e roteiro de publicação na Hostinger, com backup, migração, verificação e volta.
disable-model-invocation: true
argument-hint: "[homologacao | producao]"
---
# Publicar na Hostinger

Ambiente: $ARGUMENTS (vazio = homologação).

**Pré-requisito:** `docs/decisoes/0002-hospedagem.md` com status "aceito" e `docs/operacao/deploy.md` com os comandos reais. Sem eles, prepare-os com o agente `devops` e pare. Não improvise comando em servidor.

## Antes
- [ ] `verificar` verde no commit exato, CI verde
- [ ] `seguranca` LIBERADO e `performance` DENTRO DA META nesta versão
- [ ] Variáveis conferidas pelos nomes de `.env.example`, sem exibir valores
- [ ] `NODE_ENV=production` definido na api e na web: sem ele a api aceita o endereço local do banco
- [ ] Web envia CSP, `frame-ancestors` e `nosniff`
- [ ] Migração compatível com a versão que está no ar
- [ ] Backup novo do banco, e o último teste de restauração tem data
- [ ] Primeira publicação: domínio, HTTPS, firewall (só 80, 443 e SSH por chave), banco sem porta pública, políticas de privacidade e termos revisados, preços e contatos confirmados pelo dono

Em produção, mostre o resumo (versão, migrações, risco, como voltar) e **espere a pessoa aprovar**.

## Publicar
Imagem identificada pelo commit, migração uma única vez, troca da versão, `/health` respondendo.

## Depois
- [ ] Página inicial, solicitação de teste, login e painel, no celular
- [ ] Remover a solicitação de teste
- [ ] Logs por 10 minutos sem erro novo
- [ ] Registrar data, versão e resultado em `docs/operacao/historico.md`

Falhou? Volte à imagem anterior primeiro e investigue depois. A migração compatível fica.
