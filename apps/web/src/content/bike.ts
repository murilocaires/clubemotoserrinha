/**
 * Textos da página da moto (`/motos/[slug]`).
 * Datas e valores chegam já formatados (`10/03/2027`, `R$ 300,00`).
 */
import type { RentalQuote } from "@clube/contracts";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const retry = "Tentar de novo";
const submit = "Solicitar reserva";
const otherBikes = "Ver outras motos";

export const bike = {
  seo: {
    /** Título completo: usar como `title.absolute`, sem o modelo do layout. */
    title: (name: string) => `${name}: aluguel em Serrinha`,
    description: (name: string) =>
      `Veja o preço da moto ${name} nas suas datas e peça pelo celular, sem criar conta. Serrinha, Bahia.`,
  },

  back: "Voltar para as motos",
  photo: "Imagem ilustrativa do modelo",
  intro: {
    title: "Pronta para acompanhar seus planos.",
    text: "Simule o período e converse com a Clube sobre documentação e condições de retirada em Serrinha.",
    benefits: ["Período flexível", "Retirada em Serrinha", "Atendimento humano"],
  },
  loading: "Carregando a moto",
  loadError: {
    title: "Não conseguimos carregar esta moto",
    message: "Confira sua conexão e tente de novo.",
    retry,
  },
  notFound: {
    title: "Moto não encontrada",
    message: "Ela pode ter saído da lista. Veja as motos disponíveis para pedido.",
    back: "Ver as motos",
  },

  dates: {
    title: "Escolha seu período",
    start: "Retirada",
    end: "Devolução",
    startHelp: (lastDate: string) => `De hoje até ${lastDate}`,
    endHelp: (maxDays: number) => `Até ${plural(maxDays, "dia", "dias")} de locação`,
  },

  summary: {
    label: "Total",
    labelForDays: (days: number) => `${plural(days, "dia", "dias")} de locação`,
    noDates: "Escolha retirada e devolução.",
    checking: "Conferindo se há moto livre…",
    available: "Disponível para solicitar",
    /** Ex.: "1 semana + 1 diária". */
    composition: ({ months, weeks, dailies }: Pick<RentalQuote, "months" | "weeks" | "dailies">) =>
      [
        months > 0 ? plural(months, "mês", "meses") : null,
        weeks > 0 ? plural(weeks, "semana", "semanas") : null,
        dailies > 0 ? plural(dailies, "diária", "diárias") : null,
      ]
        .filter((part) => part !== null)
        .join(" + "),
    /** Só quando os pacotes somam mais dias que o pedido (ex.: 6 dias cobrados como 1 semana). */
    coverageNote:
      "É o menor preço para essas datas. A devolução continua no dia que você escolheu.",
  },

  unavailable: {
    title: "Sem moto livre nessas datas",
    message: "Troque a retirada ou a devolução, ou escolha outra moto.",
    action: otherBikes,
  },

  checkError: {
    title: "Não conseguimos conferir as datas",
    message: "Confira sua conexão e tente de novo.",
    retry,
  },

  contact: {
    title: "Para quem é o pedido?",
    name: "Nome",
    phone: "WhatsApp",
    phoneHelp: "Celular com DDD. A equipe responde por ele.",
  },

  /**
   * Erros do próprio navegador. Para período fora do limite, use a mensagem de
   * `periodErrors`; para resposta 400 da api, mostre `fields` como vier.
   */
  fieldErrors: {
    startDate: "Escolha a data de retirada.",
    endDate: "Escolha a data de devolução.",
    nameRequired: "Digite seu nome.",
    nameTooLong: "Use no máximo 80 caracteres no nome.",
    nameInvalid: "Digite o nome de novo, sem caracteres especiais.",
    phone: "Digite o WhatsApp com DDD, como (75) 90000-0000.",
  },

  /** Resumo de `content/privacy.ts`: mantenha os dois iguais (RP-14). */
  privacy:
    "Usamos seu nome e WhatsApp só para a equipe responder a este pedido, sem divulgar. Se ele não virar locação, apagamos os dois 90 dias depois da data de retirada pedida. Seu endereço de internet (IP) é usado por até 24 horas para evitar abuso.",

  submit: {
    action: submit,
    note: "Sem pagamento agora. A reserva depende de confirmação.",
    pending: "Enviando…",
    retry,
  },

  /** Falha de rede ou mais de 10 s. O pedido pode ter chegado: não diga que falhou. */
  submitError: {
    title: "Não sabemos se o pedido chegou",
    message:
      "Confira sua conexão e toque em Tentar de novo. Sem mudar os dados, o pedido não se repete.",
  },

  /** Recusa sem caso próprio (ex.: `IDEMPOTENCY_KEY_REUSED`). Exige chave nova. */
  rejected: {
    title: "Seu pedido não foi enviado",
    message: `Confira os dados e toque em ${submit} de novo.`,
  },

  unavailableOnSubmit: {
    title: "Essa moto não está mais livre nessas datas",
    message:
      "Seu pedido não foi enviado. Nome e WhatsApp continuam preenchidos. Troque as datas ou escolha outra moto.",
    action: otherBikes,
  },

  priceChanged: {
    title: "O preço mudou",
    message: (oldTotal: string, newTotal: string) =>
      `O total passou de ${oldTotal} para ${newTotal}. Seu pedido ainda não foi enviado.`,
    accept: (newTotal: string) => `Aceitar ${newTotal} e enviar`,
  },

  rateLimited: {
    title: "Limite de pedidos atingido",
    /** A api já diz quando tentar. Use isto só se a resposta vier sem a mensagem dela. */
    fallbackMessage: (retryAfterSeconds: number) => {
      const hours = Math.max(1, Math.ceil(retryAfterSeconds / 3600));
      return `Tente de novo em até ${plural(hours, "hora", "horas")}.`;
    },
  },

  confirmation: {
    title: "Pedido enviado",
    codeLabel: "Código do pedido",
    codeHelp: "Guarde este código para falar com a equipe.",
    pending: {
      title: "A moto ainda não está reservada",
      message: "Ela só fica reservada depois que a equipe confirmar pelo WhatsApp.",
    },
    /** Pedido retomado ao recarregar: a equipe pode já ter respondido. */
    resumed: {
      title: "A moto só fica reservada com a confirmação da equipe",
      message: "Este é o pedido que você já enviou. A resposta vem pelo WhatsApp.",
    },
    fields: {
      bike: "Moto",
      start: "Retirada",
      end: "Devolução",
      total: "Total",
      phone: "WhatsApp",
    },
    follow: {
      title: "Acompanhe pelo site",
      withAccount: "Este pedido está na sua conta.",
      withoutAccount: "Com uma conta, você vê a situação do pedido quando quiser. É opcional.",
      accountLinks: [{ href: "/app", label: "Ver minhas reservas" }],
      visitorLinks: [
        { href: "/criar-conta", label: "Criar conta" },
        { href: "/entrar", label: "Já tenho conta" },
      ],
    },
    newRequest: "Fazer outro pedido",
  },
} as const;
