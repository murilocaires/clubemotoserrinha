---
name: design-system
description: Princípios visuais, tokens, componentes base e critérios de revisão de interface da Clube. Use ao desenhar, implementar ou revisar qualquer tela.
---
# Design system

Valores atuais: `docs/design/identidade.md` e, quando existir, `apps/web/src/styles`. O CSS é a fonte final; o documento explica o porquê.

## Tokens
Nomeie pelo papel (`surface`, `text-muted`, `action`, `danger`), nunca pela cor. Espaço em múltiplos de 4px. No máximo seis tamanhos de texto e três raios de borda. Uma família tipográfica, hospedada junto do site.

## Componentes base
Button, Field (rótulo, ajuda, erro), DateRange, Money, StatusBadge, Card, Sheet/Dialog, EmptyState, DataList. Comportamento complexo (diálogo, menu) vem de biblioteca acessível, não feito à mão. Crie um novo só no segundo uso real.

## Padrões do produto
- **Preço:** total em destaque, composição logo abaixo ("1 mês" ou "1 semana + 1 dia").
- **Estado:** cor **e** texto, sempre o mesmo par em todas as áreas.
- **Painel:** abre pelo que precisa de ação hoje. Cada item mostra a próxima ação; o resto fica em detalhe.
- **Agenda:** lista por dia no celular, linha do tempo por moto no desktop.
- **Ação destrutiva:** diz o que será perdido e o botão nomeia a ação.

## Revisão
| Item | Mínimo |
|---|---|
| Contraste | 4,5:1 em texto, 3:1 em texto grande e controles |
| Toque | 44 x 44px |
| Fonte | corpo 16px, mínimo 12px; campo com 16px para o iPhone não dar zoom |
| Larguras | 360, 768 e 1280px sem rolagem horizontal, e zoom de 200% |
| Teclado | ordem lógica, foco visível, Esc fecha, foco volta à origem |
| Foco da tela | uma ação principal, entendida em 5 segundos |
| Coerência | mesma ação, mesmo nome e mesma aparência em todo o fluxo |
