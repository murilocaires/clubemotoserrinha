import "server-only";
import {
  bikeModelSchema,
  type ListedBikeModel,
  listBikeModelsSchema,
  type RentalPeriod,
  slugSchema,
} from "@clube/contracts";
import { cache } from "react";
import { apiUrl } from "./api-url";

const request = (path: string) =>
  fetch(new URL(path, apiUrl()), { cache: "no-store", signal: AbortSignal.timeout(8_000) });

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`A api respondeu ${response.status}`);
  return response.json();
}

/** O catálogo inteiro, com a situação de cada moto quando há datas. */
export async function listBikeModels(period?: RentalPeriod): Promise<ListedBikeModel[]> {
  const items: ListedBikeModel[] = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({ pageSize: "50", page: String(page), ...period });
    const response = await request(`/bike-models?${query}`);
    // O dia virou entre a conferência das datas e a consulta: mostra o catálogo sem elas.
    if (period && response.status === 400) return listBikeModels();
    const result = listBikeModelsSchema.parse(await readJson(response));
    items.push(...result.items);
    if (result.items.length === 0 || items.length >= result.total) return items;
  }
}

/** `null` quando a moto não existe ou está inativa. Metadados e página dividem a mesma busca. */
export const getBikeModel = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;
  const response = await request(`/bike-models/${slug}`);
  if (response.status === 404) return null;
  return bikeModelSchema.parse(await readJson(response));
});
