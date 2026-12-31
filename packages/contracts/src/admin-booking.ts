import { z } from "zod";
import { mobilePhoneSchema, personNameSchema } from "./booking.ts";
import { calendarDateSchema, rentalPeriodSchema } from "./period.ts";
import { rateCardSchema } from "./price.ts";

export const bookingStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "ACTIVE",
  "COMPLETED",
  "DECLINED",
  "CANCELLED",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

/** De quais estados cada ação parte e aonde chega (RP-06). Única fonte para api e tela. */
export const BOOKING_ACTIONS = {
  confirm: { from: ["PENDING"], to: "CONFIRMED" },
  /** Troca a unidade de uma reserva já confirmada. */
  swap: { from: ["CONFIRMED"], to: "CONFIRMED" },
  decline: { from: ["PENDING"], to: "DECLINED" },
  cancel: { from: ["CONFIRMED"], to: "CANCELLED" },
  pickUp: { from: ["CONFIRMED"], to: "ACTIVE" },
  return: { from: ["ACTIVE"], to: "COMPLETED" },
} as const satisfies Record<string, { from: readonly BookingStatus[]; to: BookingStatus }>;
export type BookingAction = keyof typeof BOOKING_ACTIONS;

/** POST /admin/bookings/:id/status */
export const changeBookingSchema = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["confirm", "swap"]), bikeId: z.uuid("Escolha uma moto.") }),
  z.object({ action: z.enum(["decline", "cancel", "pickUp", "return"]) }),
]);
export type ChangeBooking = z.infer<typeof changeBookingSchema>;

/** Situações em que as datas ainda podem mudar (RP-30). */
export const canChangeDates = (status: BookingStatus): boolean =>
  status === "PENDING" || status === "CONFIRMED" || status === "ACTIVE";

/** PUT /admin/bookings/:id/dates */
export const changeDatesSchema = rentalPeriodSchema;

/** GET /admin/free-bikes */
export const freeBikesQuerySchema = rentalPeriodSchema;
/** Motos livres no período, por modelo, com o preço de tabela. Inclui modelo fora do site. */
export const freeBikesSchema = z.object({
  models: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      rates: rateCardSchema,
      bikes: z.array(z.object({ id: z.uuid(), plate: z.string() })),
    }),
  ),
});
export type FreeBikes = z.infer<typeof freeBikesSchema>;

/** POST /admin/bookings: locação feita na loja, já confirmada (RP-31). */
export const createCounterBookingSchema = z.object({
  /** Repetir o mesmo envio devolve a mesma locação. */
  idempotencyKey: z.uuidv4(),
  bikeId: z.uuid("Escolha uma moto."),
  ...rentalPeriodSchema.shape,
  name: personNameSchema,
  phone: mobilePhoneSchema,
  /** Total que a equipe viu e disse ao cliente. A api recusa se for diferente (RP-12). */
  expectedTotalCents: z.int().positive(),
});
export type CreateCounterBooking = z.output<typeof createCounterBookingSchema>;
export const createdBookingSchema = z.object({ id: z.uuid() });

/** GET /admin/bookings/latest: o que o painel aberto consulta para avisar de pedido novo (RP-33). */
export const latestBookingSchema = z.object({
  latest: z.object({ id: z.uuid(), modelName: z.string(), createdAt: z.iso.datetime() }).nullable(),
});
export type LatestBooking = z.infer<typeof latestBookingSchema>;

export const adminBookingSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: bookingStatusSchema,
  modelName: z.string(),
  plate: z.string().nullable(),
  startDate: calendarDateSchema,
  endDate: calendarDateSchema,
  totalCents: z.int(),
  /** Nulos depois de apagados (RP-14). */
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  /** Em andamento com a data de devolução vencida (RP-19). */
  isLate: z.boolean(),
  /** O período terminou sem confirmação ou sem retirada. */
  isExpired: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type AdminBooking = z.infer<typeof adminBookingSchema>;

export const PAGE_SIZE = 20;

/** GET /admin/bookings */
export const listAdminBookingsQuerySchema = z.object({
  status: bookingStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export const listAdminBookingsSchema = z.object({
  items: z.array(adminBookingSchema),
  total: z.int().nonnegative(),
});

/** GET /admin/bookings/:id e resposta da mudança de estado. */
export const adminBookingDetailSchema = adminBookingSchema.extend({
  rates: rateCardSchema,
  months: z.int(),
  weeks: z.int(),
  dailies: z.int(),
  /** O que dá para fazer agora: estado e data já conferidos. */
  actions: z.array(z.enum(["confirm", "swap", "decline", "cancel", "pickUp", "return"])),
  /** Unidades livres no período, só quando dá para confirmar ou trocar. Inclui a atual. */
  freeBikes: z.array(z.object({ id: z.uuid(), plate: z.string(), isCurrent: z.boolean() })),
  /** Feito ou ligado a uma conta de cliente: dá para enviar link de nova senha. */
  hasAccount: z.boolean(),
  /** Pedido encerrado sem locação: dá para apagar o contato a pedido da pessoa (RP-28). */
  canEraseContact: z.boolean(),
  /** Outros do mesmo WhatsApp, do mais recente ao mais antigo. */
  otherBookings: z.array(adminBookingSchema),
  history: z.array(
    z.object({
      id: z.uuid(),
      action: z.string(),
      status: bookingStatusSchema,
      plate: z.string().nullable(),
      /** Período e total novos, quando as datas mudaram. */
      dates: rentalPeriodSchema.extend({ totalCents: z.int() }).nullable(),
      userName: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type AdminBookingDetail = z.infer<typeof adminBookingDetailSchema>;

/** GET /admin/overview */
export const adminOverviewSchema = z.object({
  counts: z.object({
    pending: z.int(),
    pickUpsToday: z.int(),
    returnsToday: z.int(),
    active: z.int(),
  }),
  /** Mais antigos primeiro: quem pediu antes espera há mais tempo. */
  pending: z.array(adminBookingSchema),
  /** Atrasadas, retiradas e devoluções de hoje. */
  today: z.array(adminBookingSchema),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

/** PUT /admin/bookings/:id/contact */
export const updateContactSchema = z.object({ name: personNameSchema, phone: mobilePhoneSchema });
export type UpdateContact = z.output<typeof updateContactSchema>;

export const idParamsSchema = z.object({ id: z.uuid() });
