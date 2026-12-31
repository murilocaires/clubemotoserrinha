# Estado do projeto

- **Fase:** F0 (fundação), F1 (reserva pelo site), F2 (painel) e F3 (área do cliente) concluídas.
- **Feito na F1:** home, catálogo `/motos` e página da moto com simulação e pedido, no visual do site de referência (RN-03); limite contra abuso, reenvio seguro e proteção no banco contra dupla reserva.
- **Feito na F2:** painel completo: login, visão geral, pedidos, agenda, frota com fotos, clientes, histórico e troca de senha; cabeçalhos de segurança. Specs 002, 003 e 004 em `docs/specs/`.
- **Feito na F3:** conta opcional, minhas reservas, meus dados, link de nova senha pela equipe, exclusão da conta e página `/privacidade` (spec 005). Mudou o que é guardado ou o prazo? Mude `content/privacy.ts` junto.
- **Plano Operação:** prorrogar e mudar datas, locação de balcão, equipe com dois papéis e aviso de pedido novo (spec 006).
- **Próximo passo:** F4 (produção na Hostinger).
- **Ainda não existe:** aviso com o painel fechado, documentos do cliente (PA-05), pagamento, contrato e relatórios. O primeiro administrador nasce por `pnpm admin:create`.
- **Auditoria geral (31/12/2026):** sem defeito grave; os achados foram corrigidos, com correção e exclusão de contato pelo painel (RP-28). Limite aceito: corrigir o contato ou as datas enquanto o cliente reenvia o mesmo pedido pode duplicá-lo.
- **Riscos para a F4:** segundo fator no login; limite de tentativas na borda; o proxy precisa preservar `Host` e acrescentar o IP real no fim do `X-Forwarded-For`; testar Safari e foto vinda de iPhone. Os da F1 estão em `docs/specs/001-reserva.md`.
- **Aguardando o dono:** hospedagem (ADR 0002), razão social e CNPJ para a página de privacidade (que um advogado deve conferir antes da publicação) e PA-01, PA-04 a PA-07.

Mantenha este arquivo com até 30 linhas: ele entra no contexto de toda sessão.
