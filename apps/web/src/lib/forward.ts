import "server-only";
import type { ApiError } from "@clube/contracts";
import { bike } from "@/content/bike";
import { apiUrl } from "./api-url";
import { lastForwardedIp } from "./client-ip";

/** Menor que os 10 s do navegador, para a pessoa receber uma resposta em vez de um corte. */
const TIMEOUT_MS = 8_000;

/** Repassa a requisição do navegador à api. Quem valida a entrada e decide é a api. */
export async function forwardToApi(request: Request, path: string): Promise<Response> {
  const headers = new Headers();
  const ip = lastForwardedIp(request.headers.get("x-forwarded-for"));
  if (ip) headers.set("X-Forwarded-For", ip);
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  // Corpo em fluxo: o limite de tamanho da api vale sem acumular nada aqui.
  const init: RequestInit & { duplex: "half" } = {
    method: request.method,
    headers,
    body: request.body,
    duplex: "half",
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };

  try {
    const response = await fetch(new URL(path, apiUrl()), init);
    const body = await response.arrayBuffer();
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["Content-Type", "Retry-After"]) {
      const value = response.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(body, { status: response.status, headers: responseHeaders });
  } catch {
    return errorResponse(502, "INTERNAL", bike.checkError.message);
  }
}

export function errorResponse(status: number, code: ApiError["code"], message: string): Response {
  const body: ApiError = { code, message, requestId: crypto.randomUUID() };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
