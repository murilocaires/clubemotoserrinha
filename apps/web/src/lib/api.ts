import "server-only";
import { listBikeModelsSchema } from "@clube/contracts";
import type { z } from "zod";
import { apiUrl } from "./api-url";

/** Busca na api e confere a resposta contra o contrato. */
async function get<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
  const response = await fetch(new URL(path, apiUrl()), {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`A api respondeu ${response.status} em ${path}`);
  return schema.parse(await response.json());
}

export const listBikeModels = () => get("/bike-models?pageSize=50", listBikeModelsSchema);
