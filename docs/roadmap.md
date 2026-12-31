# Roadmap

| Fase | Entrega | Pronto quando | Depende de |
|---|---|---|---|
| F0 Fundação | Monorepo, `pnpm check`, CI, Docker local, banco com seed fictício, `/health`, tokens de design | CI verde; web lê dado real da api localmente | nada |
| F1 Reserva (concluída) | Escolher moto e datas, ver preço, solicitar com limite de taxa | E2E em celular; metas de desempenho e acessibilidade | F0 |
| F2 Administração | Login próprio, cabeçalhos de segurança na web, solicitações, agenda, frota, clientes, auditoria | Confirmações simultâneas nunca duplicam locação; painel usável em 360px | F1 |
| F3 Área do cliente | Conta, minhas reservas, meus dados, nova senha, exclusão da conta e página de privacidade | Cliente nunca lê dados de outro | F2 |
| F4 Produção | Hostinger, backup restaurado em teste, monitoramento, LGPD, conteúdo real, privacidade conferida por advogado, limite de requisições na borda e demais riscos da spec 001 | Checklist de `deploy-hostinger` completo | ADR 0002, PA-05 |
| Futuro | Pagamento, caução, contrato | A definir | PA-04 |
