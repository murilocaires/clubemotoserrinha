/**
 * Política de privacidade. Descreve só o que o sistema faz: ao mudar o que é guardado,
 * para quê ou por quanto tempo (RP-13, RP-14, RP-26, RP-27), mude aqui também.
 */
export const privacy = {
  title: "Privacidade",
  description: "Que dados a Clube guarda, para quê, por quanto tempo e como pedir a exclusão.",
  intro:
    "Guardamos o mínimo para alugar uma moto para você. Não vendemos seus dados e não usamos nenhum deles para propaganda.",
  updated: "Atualizada em 31 de dezembro de 2026.",
  sections: [
    {
      title: "Quem cuida dos seus dados",
      paragraphs: [
        "A Clube Locadora de Motos, de Serrinha, Bahia, decide como seus dados são usados e responde por eles, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).",
      ],
    },
    {
      title: "O que guardamos e para quê",
      items: [
        "Ao pedir uma moto: nome, WhatsApp, moto, datas e valor. Servem para responder ao pedido e cuidar da locação.",
        "Ao criar uma conta, que é opcional: nome, WhatsApp, e-mail e senha. Servem para você entrar e acompanhar seus pedidos. A senha fica embaralhada: nem a equipe consegue ler.",
        "Ao usar o site: um código criado a partir do endereço de internet do seu aparelho, para barrar abusos e tentativas de invasão.",
        "Quando a equipe responde a um pedido: o que mudou, quando e por quem.",
      ],
    },
    {
      title: "Por que podemos usar",
      paragraphs: [
        "Usamos seus dados para atender ao pedido que você fez e cumprir a locação, para proteger o site contra abusos e para nos defender se houver uma reclamação ou processo.",
      ],
    },
    {
      title: "Por quanto tempo",
      items: [
        "Pedido que não virou locação: nome e WhatsApp são apagados 90 dias depois da data de retirada pedida.",
        "Locação feita: nome e WhatsApp são apagados 5 anos depois da devolução, prazo da lei para reclamações de consumo.",
        "Conta: até você excluir.",
        "Código do endereço de internet: cerca de 24 horas.",
      ],
      paragraphs: [
        "Depois disso, o pedido continua nos nossos registros só com moto, datas e valor.",
      ],
    },
    {
      title: "Com quem compartilhamos",
      paragraphs: [
        "Só com a empresa que hospeda o site, que guarda os dados para nós, e com autoridades, quando a lei obriga. A conversa com a equipe acontece no WhatsApp, que tem a própria política de privacidade.",
      ],
    },
    {
      title: "Cookies",
      paragraphs: [
        "Usamos um cookie só, para manter você na sua conta. Ele vence em 7 dias. O navegador também guarda o resumo do último pedido até você fechar a aba. Não há cookies de propaganda nem de medição.",
      ],
    },
    {
      title: "Seus direitos",
      paragraphs: [
        "Você pode saber que dados temos, corrigir, pedir uma cópia, pedir que sejam apagados e perguntar com quem foram compartilhados. Em Minha conta você corrige nome e WhatsApp e exclui a conta na hora.",
        "Ao excluir, apagamos os dados da conta e o contato dos pedidos que não viraram locação. O contato de uma locação feita fica até o fim do prazo de 5 anos.",
        "Se achar que não resolvemos, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
      ],
    },
  ],
  contact: {
    title: "Fale com a gente",
    text: "Para qualquer pedido sobre seus dados, chame a Clube pelo Instagram.",
    action: "Falar pelo Instagram",
  },
} as const;
