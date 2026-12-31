import { z } from "zod";

export const errorCodeSchema = z.enum([
  "INVALID_INPUT",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "BIKE_UNAVAILABLE",
  "PRICE_CHANGED",
  "IDEMPOTENCY_KEY_REUSED",
  "RATE_LIMITED",
  "INTERNAL",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const errorSchema = z.object({
  code: errorCodeSchema,
  /** Texto em português, pronto para mostrar à pessoa. */
  message: z.string(),
  /** Mensagem por campo, quando a entrada é inválida. */
  fields: z.record(z.string(), z.string()).optional(),
  requestId: z.string(),
});
export type ApiError = z.infer<typeof errorSchema>;
