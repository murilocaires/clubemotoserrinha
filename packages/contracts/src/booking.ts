import { z } from "zod";
import { slugSchema } from "./catalog.ts";
import { errorSchema } from "./errors.ts";
import { calendarDateSchema, rentalPeriodSchema } from "./period.ts";
import { rateCardSchema } from "./price.ts";

const PHONE_MESSAGE = "Digite o WhatsApp com DDD, como (75) 90000-0000.";

/** Aceita o celular como a pessoa digita e entrega +55DDNNNNNNNNN. */
export const mobilePhoneSchema = z
  .string(PHONE_MESSAGE)
  .max(40, PHONE_MESSAGE)
  .transform((value) => value.replace(/\D/g, ""))
  .pipe(z.string().regex(/^(?:55)?[1-9]{2}9\d{8}$/, PHONE_MESSAGE))
  .transform((digits) => `+55${digits.slice(-11)}`);

export const personNameSchema = z
  .string()
  .trim()
  .min(1, "Digite seu nome.")
  .max(80, "Use até 80 letras.")
  // O PostgreSQL recusa o caractere nulo; os demais de controle não fazem parte de um nome.
  .regex(/^\P{Cc}*$/u, "Confira o nome.");

/** POST /bookings */
export const createBookingSchema = z.object({
  /** Gerada no navegador. Repetir o mesmo envio usa a mesma chave; mudar um dado exige outra. */
  idempotencyKey: z.uuidv4(),
  bikeModelSlug: slugSchema,
  ...rentalPeriodSchema.shape,
  name: personNameSchema,
  phone: mobilePhoneSchema,
  /** Total que a pessoa viu. A api recalcula e recusa se for diferente (RP-12). */
  expectedTotalCents: z.int().positive(),
});
export type CreateBookingInput = z.input<typeof createBookingSchema>;
export type CreateBooking = z.output<typeof createBookingSchema>;

/** Letras e números que não se confundem ao ditar: sem 0, 1, I e O. */
export const BOOKING_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const BOOKING_CODE_LENGTH = 8;

/**
 * Resposta 201 do pedido, igual no reenvio. Também é tudo o que a web pode guardar
 * em sessionStorage (CA-6): nunca inclua nome ou telefone.
 */
export const bookingReceiptSchema = z.object({
  code: z.string().regex(/^[2-9A-HJ-NP-Z]{8}$/),
  bikeModel: z.object({ slug: z.string(), name: z.string() }),
  startDate: calendarDateSchema,
  endDate: calendarDateSchema,
  totalCents: z.int().positive(),
  /** O pedido entrou na conta de quem o enviou. */
  inAccount: z.boolean(),
});
export type BookingReceipt = z.infer<typeof bookingReceiptSchema>;

/** Resposta 409 do pedido. Na mudança de preço vêm os valores novos, para refazer a conta. */
export const createBookingConflictSchema = z.discriminatedUnion("code", [
  errorSchema.extend({ code: z.literal("PRICE_CHANGED"), rates: rateCardSchema }),
  errorSchema.extend({ code: z.enum(["BIKE_UNAVAILABLE", "IDEMPOTENCY_KEY_REUSED"]) }),
]);
export type CreateBookingConflict = z.infer<typeof createBookingConflictSchema>;
