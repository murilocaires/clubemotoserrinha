import { z } from "zod";
import { calendarDateSchema } from "./period.ts";

/** POST /admin/customers/search: em corpo, para nome e telefone não irem ao endereço. */
export const searchCustomersSchema = z.object({
  search: z
    .string()
    .trim()
    .max(80)
    .regex(/^\P{Cc}*$/u),
  page: z.int().min(1).max(10_000).default(1),
});

export const customerSchema = z.object({
  phone: z.string(),
  /** Do pedido mais recente. */
  name: z.string().nullable(),
  bookings: z.int(),
  /** Os que viraram locação. */
  rentals: z.int(),
  lastStartDate: calendarDateSchema,
  lastBookingId: z.uuid(),
});
export type Customer = z.infer<typeof customerSchema>;

export const listCustomersSchema = z.object({ items: z.array(customerSchema), total: z.int() });
export type ListCustomers = z.infer<typeof listCustomersSchema>;
