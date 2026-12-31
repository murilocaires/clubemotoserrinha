import { z } from "zod";

const cents = z.int().positive();

export const bikeModelSchema = z.object({
  slug: z.string(),
  name: z.string(),
  dailyCents: cents,
  weeklyCents: cents,
  monthlyCents: cents,
});
export type BikeModel = z.infer<typeof bikeModelSchema>;

export const listBikeModelsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const listBikeModelsSchema = z.object({
  items: z.array(bikeModelSchema),
  total: z.int().nonnegative(),
});
export type ListBikeModels = z.infer<typeof listBikeModelsSchema>;
