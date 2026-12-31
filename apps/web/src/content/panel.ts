import type { BookingAction, BookingStatus } from "@clube/contracts";

interface MessageData {
  name: string;
  code: string;
  bike: string;
  start: string;
  end: string;
}
const hello = ({ name }: MessageData) => `Olá${name && `, ${name}`}! Aqui é da Clube.`;
const rental = ({ code, bike, start, end }: MessageData) =>
  `${bike}, de ${start} a ${end} (pedido ${code})`;

/** Textos do painel da equipe. */
export const panel = {
  title: "Painel",
  loading: "Carregando",
  errors: {
    forbidden: "Não foi possível atender ao pedido.",
    refused: "Não foi possível fazer isso. Atualize a página e confira.",
  },
  loadError: {
    title: "Não conseguimos carregar",
    message: "Confira sua internet e tente de novo.",
    retry: "Tentar de novo",
  },
  login: {
    title: "Entrar no painel",
    text: "Área da equipe da Clube.",
    email: "E-mail",
    password: "Senha",
    action: "Entrar",
    pending: "Entrando",
    failed: "Não conseguimos entrar agora. Confira sua internet e tente de novo.",
    back: "Voltar ao site",
  },
  menu: {
    label: "Painel",
    section: "Gestão da locadora",
    open: "Abrir menu",
    close: "Fechar menu",
    overview: "Visão geral",
    bookings: "Pedidos",
    waiting: (count: number) => (count === 1 ? "1 sem resposta" : `${count} sem resposta`),
    site: "Ver o site",
    signOut: "Sair",
    signingOut: "Saindo",
    signOutFailed: "Não deu para sair. Tente de novo.",
  },
  overview: {
    hello: (name: string) => `Olá, ${name}`,
    counts: {
      pending: { label: "Pedidos novos", help: "aguardando resposta" },
      pickUps: { label: "Retiradas", help: "para hoje ou atrasadas" },
      returns: { label: "Devoluções", help: "para hoje ou atrasadas" },
      active: { label: "Motos na rua", help: "locações em andamento" },
    },
    pending: "Pedidos aguardando resposta",
    allPending: "Ver todos",
    noPending: {
      title: "Nenhum pedido esperando",
      text: "Os novos pedidos do site aparecem aqui.",
    },
    today: "Hoje na loja",
    noToday: {
      title: "Nada marcado para hoje",
      text: "Retiradas, devoluções e atrasos aparecem aqui.",
    },
  },
  bookings: {
    title: "Pedidos",
    text: "Responda, entregue e receba as motos.",
    filter: "Filtrar por situação",
    all: "Todos",
    empty: {
      title: "Nenhum pedido aqui",
      text: "Quando houver pedidos nesta situação, eles aparecem aqui.",
    },
    columns: {
      customer: "Cliente",
      bike: "Moto",
      period: "Período",
      total: "Valor",
      status: "Situação",
    },
    pages: "Páginas",
    page: (page: number, pages: number) => `Página ${page} de ${pages}`,
    previous: "Anterior",
    next: "Próxima",
  },
  status: {
    PENDING: "Aguardando resposta",
    CONFIRMED: "Confirmada",
    ACTIVE: "Em andamento",
    COMPLETED: "Concluída",
    DECLINED: "Recusada",
    CANCELLED: "Cancelada",
  } satisfies Record<BookingStatus, string>,
  late: "Atrasada",
  noContact: "Contato apagado",
  booking: {
    title: (code: string) => `Pedido ${code}`,
    back: "Pedidos",
    received: (moment: string) => `Recebido em ${moment}`,
    rental: "Locação",
    fields: {
      bike: "Moto",
      plate: "Placa",
      start: "Retirada",
      end: "Devolução",
      composition: "Composição",
      total: "Total",
    },
    days: (days: number) => (days === 1 ? "1 dia" : `${days} dias`),
    noPlate: "A definir",
    customer: "Cliente",
    whatsapp: "Abrir conversa no WhatsApp",
    contactDeleted: "O contato foi apagado porque o prazo de guarda terminou.",
    history: "Histórico",
    created: "Pedido feito pelo site",
    by: (name: string, moment: string) => `${name}, ${moment}`,
    notFound: { title: "Pedido não encontrado", back: "Ver pedidos" },
  },
  actions: {
    title: "O que fazer agora",
    none: "Não há mais nada a fazer neste pedido.",
    expired: "O período deste pedido já passou: não dá mais para confirmar nem entregar.",
    chooseBike: "Qual moto fica com esta reserva?",
    noFreeBike: {
      title: "Nenhuma moto livre nesse período",
      text: "Recuse o pedido ou combine outras datas com o cliente.",
    },
    changeBike: "Trocar a moto",
    pending: "Salvando",
    back: "Voltar",
    failed: "Não sabemos se a mudança foi salva. Confira a situação antes de repetir.",
    names: {
      confirm: "Confirmar reserva",
      decline: "Recusar pedido",
      cancel: "Cancelar reserva",
      pickUp: "Registrar retirada",
      return: "Registrar devolução",
    } satisfies Record<BookingAction, string>,
    /** Não dá para desfazer pelo painel: pergunta antes. */
    questions: {
      decline: "Recusar este pedido? Isso não pode ser desfeito.",
      cancel: "Cancelar esta reserva? A moto fica livre e isso não pode ser desfeito.",
      pickUp: "O cliente está levando a moto agora?",
      return: "A moto voltou para a loja?",
    } satisfies Record<Exclude<BookingAction, "confirm">, string>,
    done: {
      confirm: "Reserva confirmada. Avise o cliente pelo WhatsApp.",
      decline: "Pedido recusado. Avise o cliente pelo WhatsApp.",
      cancel: "Reserva cancelada. Avise o cliente pelo WhatsApp.",
      pickUp: "Retirada registrada.",
      return: "Devolução registrada. A moto está livre.",
    } satisfies Record<BookingAction, string>,
  },
  whatsapp: {
    PENDING: (data) => `${hello(data)} Recebemos seu pedido: ${rental(data)}.`,
    CONFIRMED: (data) => `${hello(data)} Sua reserva está confirmada: ${rental(data)}.`,
    ACTIVE: (data) => `${hello(data)} Sobre a sua locação: ${rental(data)}.`,
    COMPLETED: (data) => `${hello(data)} Obrigado por rodar com a gente: ${rental(data)}.`,
    DECLINED: (data) => `${hello(data)} Não conseguimos atender ao seu pedido: ${rental(data)}.`,
    CANCELLED: (data) => `${hello(data)} Sua reserva foi cancelada: ${rental(data)}.`,
  } satisfies Record<BookingStatus, (data: MessageData) => string>,
};
