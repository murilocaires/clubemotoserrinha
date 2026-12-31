import "server-only";
import { bikeModelSchema, listBikeModelsSchema, slugSchema } from "@clube/contracts";
import { cache } from "react";
import { apiUrl } from "./api-url";

const request = (path: string) =>
  fetch(new URL(path, apiUrl()), { cache: "no-store", signal: AbortSignal.timeout(8_000) });

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`A api respondeu ${response.status}`);
  return response.json();
}

export const listBikeModels = async () =>
  listBikeModelsSchema.parse(await readJson(await request("/bike-models?pageSize=50")));

/** `null` quando a moto não existe ou está inativa. Metadados e página dividem a mesma busca. */
export const getBikeModel = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;
  const response = await request(`/bike-models/${slug}`);
  if (response.status === 404) return null;
  return bikeModelSchema.parse(await readJson(response));
});
