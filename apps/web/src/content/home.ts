export const home = {
  brand: "Clube Locadora de Motos",
  city: "Serrinha, Bahia",
  title: "Aluguel de motos para trabalhar e rodar em Serrinha",
  intro: "Escolha a moto, marque as datas e veja o total antes de pedir.",
  description: "Alugue uma moto por dia, semana ou mês em Serrinha, Bahia.",
  seo: {
    /** Título completo: usar como `title.absolute`, sem o modelo do layout. */
    title: "Aluguel de motos em Serrinha | Clube Locadora de Motos",
    description:
      "Veja os preços das motos, escolha as datas e peça pelo celular, sem criar conta. Serrinha, Bahia.",
  },
  bikesTitle: "Escolha sua moto",
  /** Ação do cartão da moto. */
  bikeAction: "Ver datas e total",
  rates: { daily: "Dia", weekly: "Semana", monthly: "Mês" },
  loading: "Carregando as motos",
  empty: "Não há motos para alugar no momento. Volte outro dia.",
  error: {
    title: "Não conseguimos carregar as motos",
    message: "Confira sua conexão e tente de novo.",
    retry: "Tentar de novo",
  },
  notFound: { title: "Essa página não existe", back: "Ver as motos" },
} as const;
