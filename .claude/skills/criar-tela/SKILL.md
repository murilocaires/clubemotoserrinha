---
name: criar-tela
description: Passo a passo para criar ou alterar tela em Next.js com dados reais, estados completos, responsividade e acessibilidade. Use ao trabalhar em apps/web.
---
# Criar tela

1. **Insumos.** Leia a spec, `docs/design/<tela>.md`, o contrato e os textos em `src/content`.
2. **Dados.** Busque no componente de servidor, com o cliente de API que valida a resposta pelo contrato. Defina o cache de propósito: catálogo pode ter; reserva, cliente e painel não.
3. **Estrutura em 360px.** Monte primeiro no celular, com componentes de `components/ui`. Depois acrescente as larguras maiores.
4. **Estados.** Carregando com o formato do conteúdo, vazio com próxima ação, erro com nova tentativa e sucesso. Falha de rede nunca pode deixar a tela esperando para sempre.
5. **Interação.** Cliente só na folha interativa. Envio desabilitado enquanto processa, foco no primeiro erro, mudança anunciada por `aria-live`.
6. **Páginas públicas.** Metadados, URL canônica, imagem social e dado estruturado só com informação confirmada.
7. **Prove.** Capture em 360, 768 e 1280px e olhe. Sem rolagem horizontal, nada coberto por barra fixa, tudo alcançável por teclado, console limpo.
