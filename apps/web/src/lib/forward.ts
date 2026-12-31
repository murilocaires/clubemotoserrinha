import "server-only";
import type { ApiError } from "@clube/contracts";
import { bike } from "@/content/bike";
import { panel } from "@/content/panel";
import { apiUrl } from "./api-url";
import { lastForwardedIp } from "./client-ip";

/** Menor que os 10 s do navegador, para a pessoa receber uma resposta em vez de um corte. */
const TIMEOUT_MS = 8_000;

/** Só o próprio site pode agir em nome de quem está com a sessão aberta. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return URL.canParse(origin ?? "") && new URL(origin ?? "").host === request.headers.get("host");
}

/**
 * Escrita com sessão: leva o cookie à api e traz de volta o que ela mandar gravar.
 * As outras rotas não repassam cookie nenhum.
 */
export async function forwardWithSession(
  request: Request,
  path: string,
  timeoutMs?: number,
): Promise<Response> {
  if (!isSameOrigin(request)) return errorResponse(403, "FORBIDDEN", panel.errors.forbidden);
  return forwardToApi(request, path, { withSession: true, ...(timeoutMs && { timeoutMs }) });
}

/** Repassa a requisição do navegador à api. Quem valida a entrada e decide é a api. */
export async function forwardToApi(
  request: Request,
  path: string,
  { withSession = false, timeoutMs = TIMEOUT_MS } = {},
): Promise<Response> {
  const headers = new Headers();
  const ip = lastForwardedIp(request.headers.get("x-forwarded-for"));
  if (ip) headers.set("X-Forwarded-For", ip);
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  const cookie = withSession && request.headers.get("cookie");
  if (cookie) headers.set("Cookie", cookie);

  // Corpo em fluxo: o limite de tamanho da api vale sem acumular nada aqui.
  const init: RequestInit & { duplex: "half" } = {
    method: request.method,
    headers,
    body: request.body,
    duplex: "half",
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  };

  try {
    const response = await fetch(new URL(path, apiUrl()), init);
    const body = await response.arrayBuffer();
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["Content-Type", "Retry-After"]) {
      const value = response.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    const setCookie = withSession && response.headers.get("set-cookie");
    if (setCookie) responseHeaders.set("Set-Cookie", setCookie);
    // Resposta 204 não aceita corpo, nem vazio.
    return new Response(body.byteLength > 0 ? body : null, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return errorResponse(502, "INTERNAL", bike.checkError.message);
  }
}

export function errorResponse(status: number, code: ApiError["code"], message: string): Response {
  const body: ApiError = { code, message, requestId: crypto.randomUUID() };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
