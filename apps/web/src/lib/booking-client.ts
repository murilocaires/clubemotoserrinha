import {
  availabilitySchema,
  type BookingReceipt,
  bookingReceiptSchema,
  type CreateBooking,
  createBookingConflictSchema,
  errorSchema,
  type RateCard,
  type RentalPeriod,
} from "@clube/contracts";
import { bike } from "@/content/bike";
import { request } from "./request";

export type FieldErrors = Partial<Record<"startDate" | "endDate" | "name" | "phone", string>>;

type Failure = { kind: "failed" } | { kind: "invalid"; fields: FieldErrors };

export type AvailabilityResult = { kind: "available" } | { kind: "unavailable" } | Failure;

export type SubmitResult =
  | { kind: "confirmed"; receipt: BookingReceipt }
  | { kind: "unavailable" }
  | { kind: "priceChanged"; rates: RateCard }
  | { kind: "rateLimited"; message: string }
  | { kind: "rejected" }
  | Failure;

/** Mensagens da api para os campos que a tela tem; `null` se nenhuma serve. */
function readFields(body: unknown): FieldErrors | null {
  const { startDate, endDate, name, phone } = errorSchema.safeParse(body).data?.fields ?? {};
  const fields: FieldErrors = {
    ...(startDate && { startDate }),
    ...(endDate && { endDate }),
    ...(name && { name }),
    ...(phone && { phone }),
  };
  return Object.keys(fields).length > 0 ? fields : null;
}

export async function checkAvailability(
  slug: string,
  period: RentalPeriod,
  cancel: AbortSignal,
): Promise<AvailabilityResult> {
  try {
    const url = `/api/bike-models/${slug}/availability?${new URLSearchParams(period)}`;
    const { response, body } = await request(url, {}, { cancel });
    if (response.ok) {
      return { kind: availabilitySchema.parse(body).available ? "available" : "unavailable" };
    }
    // A moto saiu do catálogo com a página aberta.
    if (response.status === 404) return { kind: "unavailable" };
    const fields = response.status === 400 ? readFields(body) : null;
    return fields ? { kind: "invalid", fields } : { kind: "failed" };
  } catch {
    return { kind: "failed" };
  }
}

export async function submitBooking(booking: CreateBooking): Promise<SubmitResult> {
  try {
    const { response, body } = await request("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });
    if (response.ok) return { kind: "confirmed", receipt: bookingReceiptSchema.parse(body) };

    switch (response.status) {
      case 400: {
        const fields = readFields(body);
        return fields ? { kind: "invalid", fields } : { kind: "rejected" };
      }
      case 404:
        return { kind: "unavailable" };
      case 409: {
        const conflict = createBookingConflictSchema.safeParse(body).data;
        if (conflict?.code === "PRICE_CHANGED") {
          return { kind: "priceChanged", rates: conflict.rates };
        }
        return { kind: conflict?.code === "BIKE_UNAVAILABLE" ? "unavailable" : "rejected" };
      }
      case 429: {
        const seconds = Number(response.headers.get("Retry-After")) || 0;
        const message =
          errorSchema.safeParse(body).data?.message ?? bike.rateLimited.fallbackMessage(seconds);
        return { kind: "rateLimited", message };
      }
      default:
        // Em erro do servidor o pedido pode ter sido registrado: a chave precisa continuar a mesma.
        return { kind: response.status >= 500 ? "failed" : "rejected" };
    }
  } catch {
    return { kind: "failed" };
  }
}
