# Estado do projeto

- **Fase:** F0 (fundação), F1 (reserva pelo site) e F2 (painel) concluídas.
- **Feito na F1:** home, catálogo `/motos` e página da moto com simulação e pedido, no visual do site de referência (RN-03); limite contra abuso, reenvio seguro e proteção no banco contra dupla reserva.
- **Feito na F2:** painel completo: login, visão geral, pedidos, agenda, frota com fotos, clientes, histórico e troca de senha; cabeçalhos de segurança. Specs 002, 003 e 004 em `docs/specs/`.
- **Próximo passo:** F3 (área do cliente) ou F4 (produção na Hostinger), à escolha do dono.
- **Ainda não existe:** contas da equipe pela tela (use `pnpm admin:create`) e documentos do cliente (F3).
- **Riscos para a F4:** segundo fator no login; limite de tentativas na borda; o proxy precisa preservar `Host` e acrescentar o IP real no fim do `X-Forwarded-For`; testar Safari e foto vinda de iPhone. Os da F1 estão em `docs/specs/001-reserva.md`.
- **Aguardando o dono:** hospedagem (ADR 0002), direito de uso das fotos, texto de privacidade e PA-01, PA-04 a PA-07.

Mantenha este arquivo com até 30 linhas: ele entra no contexto de toda sessão.
