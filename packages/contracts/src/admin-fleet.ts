import { z } from "zod";
import { bikeModelSchema } from "./catalog.ts";

export const bikeStatusSchema = z.enum(["AVAILABLE", "MAINTENANCE", "INACTIVE"]);
export type BikeStatus = z.infer<typeof bikeStatusSchema>;

/** Folga grande para qualquer moto; barra erro de digitação e estouro na conta do total. */
const MAX_PRICE_CENTS = 5_000_000;
const priceSchema = z
  .int()
  .min(100, "O mínimo é R$ 1,00.")
  .max(MAX_PRICE_CENTS, "O máximo é R$ 50.000,00.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^\P{Cc}*$/u)
    .transform((value) => value || null);

/** POST /admin/bike-models e PUT /admin/bike-models/:id */
export const saveBikeModelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^\P{Cc}*$/u)
    .regex(/[a-z0-9]/i, "Use pelo menos uma letra ou número."),
  category: optionalText(24),
  tagline: optionalText(80),
  dailyCents: priceSchema,
  weeklyCents: priceSchema.nullable(),
  monthlyCents: priceSchema.nullable(),
});
export type SaveBikeModel = z.output<typeof saveBikeModelSchema>;

/** PUT /admin/bike-models/:id/visibility */
export const setVisibilitySchema = z.object({ isActive: z.boolean() });

/** Aceita a placa com espaço, hífen e minúsculas; guarda só letras e números. */
export const plateSchema = z
  .string()
  .max(20, "Digite a placa, como ABC1D23.")
  .transform((value) => value.replace(/[^a-z0-9]/gi, "").toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{3}\d[A-Z\d]\d{2}$/, "Digite a placa, como ABC1D23."));

/** POST /admin/bike-models/:id/bikes */
export const addBikeSchema = z.object({ plate: plateSchema });

/** PUT /admin/bikes/:id/status */
export const setBikeStatusSchema = z.object({ status: bikeStatusSchema });

export const adminBikeSchema = z.object({
  id: z.uuid(),
  plate: z.string(),
  status: bikeStatusSchema,
  /** Reservas confirmadas ou em andamento: enquanto houver, não dá para inativar (RP-20). */
  openBookings: z.int(),
  /** Nunca teve reserva: placa digitada errado pode ser excluída. */
  canDelete: z.boolean(),
});
export type AdminBike = z.infer<typeof adminBikeSchema>;

export const adminBikeModelSchema = bikeModelSchema.extend({
  id: z.uuid(),
  isActive: z.boolean(),
  bikes: z.array(adminBikeSchema),
  /** Já teve algum pedido: não pode ser excluído (RP-21). */
  hasBookings: z.boolean(),
});
export type AdminBikeModel = z.infer<typeof adminBikeModelSchema>;

/** GET /admin/bike-models */
export const listAdminBikeModelsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export const listAdminBikeModelsSchema = z.object({
  items: z.array(adminBikeModelSchema),
  total: z.int().nonnegative(),
});

/** POST /admin/bike-models/:id/photo recebe o arquivo no corpo. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
