/** Lista de motos: cartões, busca por datas e a página `/motos`. */
export const catalog = {
  seo: {
    title: "Nossas motos",
    description: "Compare os modelos, escolha as datas e simule a locação. Serrinha, Bahia.",
  },
  breadcrumb: { home: "Início", current: "Nossas motos", label: "Você está em" },
  eyebrow: "Seu caminho começa aqui",
  title: "Qual é a sua próxima moto?",
  text: "Escolha o período, compare os planos e simule sua locação.",

  search: {
    title: "Quando vamos rodar?",
    text: "Escolha as datas e encontre sua moto.",
    start: "Retirada",
    end: "Devolução",
    action: "Buscar motos",
    actionInCatalog: "Ver disponibilidade",
    pending: "Buscando…",
  },

  filter: { label: "Filtrar por categoria", all: "Todas" },
  count: (total: number) => (total === 1 ? "1 moto no catálogo" : `${total} motos no catálogo`),

  rates: { daily: "Diária", weekly: "Semana", monthly: "Mês" },
  card: {
    action: "Simular locação",
    photoCredit: "Imagem ilustrativa",
    askDates: "Consulte as datas",
    available: "Disponível",
    unavailable: "Indisponível",
    total: (days: number) => `Total por ${days === 1 ? "1 dia" : `${days} dias`}`,
  },
  note: "Catálogo de demonstração. Modelos, preços e condições sujeitos à confirmação da Clube.",

  loading: "Carregando as motos",
  empty: "Não há motos para alugar no momento. Volte outro dia.",
  error: {
    title: "Não conseguimos carregar as motos",
    message: "Confira sua conexão e tente de novo.",
    retry: "Tentar de novo",
  },
} as const;
