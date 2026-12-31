import { z } from "zod";
import { bookingStatusSchema } from "./admin-booking.ts";
import { mobilePhoneSchema, personNameSchema } from "./booking.ts";
import { calendarDateSchema } from "./period.ts";

/** GET /account */
export const accountSchema = z.object({ name: z.string(), email: z.string(), phone: z.string() });
export type Account = z.infer<typeof accountSchema>;

/** PUT /account */
export const updateAccountSchema = z.object({
  name: personNameSchema,
  phone: mobilePhoneSchema,
  /** Obrigatória só ao mudar o WhatsApp: é nele que chega o link de nova senha (RP-25). */
  password: z.string().max(200).optional(),
});
export type UpdateAccount = z.output<typeof updateAccountSchema>;

/** POST /account/bookings/claim: só quem fez o pedido conhece a chave de envio (RP-23). */
export const claimBookingSchema = z.object({ idempotencyKey: z.uuidv4() });

/** POST /account/delete */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Digite sua senha.").max(200),
});

export const myBookingSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: bookingStatusSchema,
  modelName: z.string(),
  imageUrl: z.string().nullable(),
  /** Só depois da retirada: antes a equipe ainda pode trocar a moto. */
  plate: z.string().nullable(),
  startDate: calendarDateSchema,
  endDate: calendarDateSchema,
  months: z.int(),
  weeks: z.int(),
  dailies: z.int(),
  totalCents: z.int(),
  isLate: z.boolean(),
  /** O período terminou sem a moto ter sido retirada. */
  isExpired: z.boolean(),
  canCancel: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type MyBooking = z.infer<typeof myBookingSchema>;

/** GET /account/bookings: a página vale para o histórico; as atuais vêm sempre. */
export const listMyBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export const listMyBookingsSchema = z.object({
  current: z.array(myBookingSchema),
  past: z.array(myBookingSchema),
  pastTotal: z.int(),
});
export type ListMyBookings = z.infer<typeof listMyBookingsSchema>;
