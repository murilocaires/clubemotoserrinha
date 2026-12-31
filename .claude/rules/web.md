---
paths:
  - "apps/web/**/*.{ts,tsx,css}"
---
# Web
- Grupos de rota: `(site)`, `app` (cliente), `admin`. Cada um com `loading`, `error` e `not-found`.
- O layout protegido redireciona por conveniência; quem protege o dado é a API.
- Período e filtros vivem na URL, para poder compartilhar e voltar.
- Formulário usa o schema do contrato, mostra erro ao lado do campo, preserva o que foi digitado e bloqueia envio duplo.
- Preço e disponibilidade exibidos são estimativa; o valor que vale vem da API na resposta.
- Tailwind 4 com tokens de `src/styles`. Sem cor em hexadecimal nem valor arbitrário no JSX, salvo tamanho de texto de título para seguir o visual de referência (RN-03).
- Imagem com `next/image`, dimensões e `sizes`; só a principal da primeira dobra tem prioridade.
- HTML semântico primeiro: `button` age, `a` navega, `label` ligado ao campo, foco visível, `prefers-reduced-motion` respeitado.
- Área do cliente e painel: `noindex` e sem cache compartilhado.
