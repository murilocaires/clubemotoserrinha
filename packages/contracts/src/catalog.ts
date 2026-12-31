import { z } from "zod";
import { calendarDateSchema } from "./period.ts";
import { rateCardSchema } from "./price.ts";

export const slugSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const bikeModelSchema = z.object({
  slug: z.string(),
  name: z.string(),
  /** Etiqueta do cartão, como "Econômica". */
  category: z.string().nullable(),
  /** Frase curta do cartão. */
  tagline: z.string().nullable(),
  /** Sempre do próprio site: foto enviada pelo painel ou arquivo dos exemplos. */
  imageUrl: z
    .string()
    .regex(/^\/(?:fotos\/[0-9a-f-]{36}|images\/[\w-]+\.(?:jpg|png|webp))$/)
    .nullable(),
  ...rateCardSchema.shape,
});
export type BikeModel = z.infer<typeof bikeModelSchema>;

/** GET /bike-models */
export const listBikeModelsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
    /** Com as duas datas, cada moto diz se está livre. */
    startDate: calendarDateSchema.optional(),
    endDate: calendarDateSchema.optional(),
  })
  .refine(({ startDate, endDate }) => !startDate === !endDate, {
    path: ["endDate"],
    message: "Informe a retirada e a devolução.",
  });
export type ListBikeModelsQuery = z.output<typeof listBikeModelsQuerySchema>;

/** `available` é nulo quando a consulta não tem datas. */
export const listedBikeModelSchema = bikeModelSchema.extend({ available: z.boolean().nullable() });
export type ListedBikeModel = z.infer<typeof listedBikeModelSchema>;

export const listBikeModelsSchema = z.object({
  items: z.array(listedBikeModelSchema),
  total: z.int().nonnegative(),
});
export type ListBikeModels = z.infer<typeof listBikeModelsSchema>;

/** GET /bike-models/:slug (responde bikeModelSchema) e /bike-models/:slug/availability */
export const bikeModelParamsSchema = z.object({ slug: slugSchema });

/** A consulta de disponibilidade recebe rentalPeriodSchema e responde isto. */
export const availabilitySchema = z.object({ available: z.boolean() });
export type Availability = z.infer<typeof availabilitySchema>;
