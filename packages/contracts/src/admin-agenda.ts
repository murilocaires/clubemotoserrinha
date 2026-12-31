import { z } from "zod";
import { bikeStatusSchema } from "./admin-fleet.ts";
import { calendarDateSchema } from "./period.ts";

export const AGENDA_DAYS = 14;
/** Motos por página. */
export const AGENDA_PAGE_SIZE = 50;

/** Datas fora disso só chegam por engano no endereço. */
export const agendaDateSchema = calendarDateSchema.refine(
  (date) => date >= "2020-01-01" && date <= "2100-01-01",
  "Escolha uma data entre 2020 e 2100.",
);

/** GET /admin/agenda */
export const agendaQuerySchema = z.object({
  startDate: agendaDateSchema,
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const agendaBookingSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: z.enum(["CONFIRMED", "ACTIVE"]),
  customerName: z.string().nullable(),
  startDate: calendarDateSchema,
  /** Dia da devolução, já livre para outra retirada (RP-01). */
  endDate: calendarDateSchema,
  isLate: z.boolean(),
});
export type AgendaBooking = z.infer<typeof agendaBookingSchema>;

const agendaBikeSchema = z.object({
  id: z.uuid(),
  plate: z.string(),
  modelName: z.string(),
  status: bikeStatusSchema,
  /** Em ordem de retirada, sem sobreposição. */
  bookings: z.array(agendaBookingSchema),
});
export type AgendaBike = z.infer<typeof agendaBikeSchema>;

export const agendaSchema = z.object({ items: z.array(agendaBikeSchema), total: z.int() });
