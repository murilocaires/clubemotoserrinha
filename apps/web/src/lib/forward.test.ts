import { errorSchema } from "@clube/contracts";
import { afterEach, expect, test, vi } from "vitest";
import { lastForwardedIp } from "./client-ip";
import { forwardToApi, forwardWithSession } from "./forward";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubApi(answer: () => Promise<Response>) {
  const api = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>(answer);
  vi.stubGlobal("fetch", api);
  return api;
}

const post = (headers: Record<string, string>) =>
  new Request("http://site.test/api/bookings", { method: "POST", headers, body: "{}" });

test("usa só o IP que o proxy da borda acrescentou no fim", () => {
  expect(lastForwardedIp("1.1.1.1, 2.2.2.2,  203.0.113.7 ")).toBe("203.0.113.7");
  expect(lastForwardedIp("2001:db8::1")).toBe("2001:db8::1");
  expect(lastForwardedIp("")).toBeUndefined();
  expect(lastForwardedIp(null)).toBeUndefined();
});

test("não repassa IP forjado nem cabeçalho que a api não precisa", async () => {
  const api = stubApi(async () => Response.json({}));
  await forwardToApi(
    post({
      "Content-Type": "text/plain",
      "X-Forwarded-For": "9.9.9.9, 203.0.113.7",
      "X-Real-IP": "9.9.9.9",
      Cookie: "a=1",
    }),
    "/bookings",
  );
  const sent = new Headers(api.mock.calls[0]?.[1].headers);
  expect(Object.fromEntries(sent)).toEqual({
    "content-type": "text/plain",
    "x-forwarded-for": "203.0.113.7",
  });
});

test("devolve status, corpo e prazo de nova tentativa sem deixar guardar em cache", async () => {
  stubApi(async () =>
    Response.json(
      { code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": "3600", "X-Interno": "1" } },
    ),
  );
  const response = await forwardToApi(post({}), "/bookings");
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ code: "RATE_LIMITED" });
  expect(response.headers.get("Retry-After")).toBe("3600");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.has("X-Interno")).toBe(false);
});

test("com a api fora do ar, responde 502 no formato de erro do contrato", async () => {
  stubApi(() => Promise.reject(new TypeError("fetch failed")));
  const response = await forwardToApi(post({}), "/bookings");
  expect(response.status).toBe(502);
  expect(errorSchema.parse(await response.json()).code).toBe("INTERNAL");
});

test("desiste da api em 8 segundos, antes dos 10 do navegador", async () => {
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
  vi.stubGlobal("fetch", async (_url: URL, init: RequestInit) => {
    init.signal?.throwIfAborted();
    return Response.json({});
  });
  const response = await forwardToApi(post({}), "/bookings");
  expect(timeout).toHaveBeenCalledWith(8_000);
  expect(response.status).toBe(502);
});

const sessionPost = (headers: Record<string, string>) =>
  forwardWithSession(post({ Host: "site.test", Cookie: "clube_sessao=x", ...headers }), "/auth/x");

test("com sessão, leva o cookie à api e devolve o que ela gravar", async () => {
  const api = stubApi(
    async () => new Response(null, { status: 204, headers: { "Set-Cookie": "clube_sessao=y" } }),
  );
  const response = await sessionPost({ Origin: "http://site.test" });
  expect(new Headers(api.mock.calls[0]?.[1].headers).get("cookie")).toBe("clube_sessao=x");
  expect(response.status).toBe(204);
  expect(response.headers.get("set-cookie")).toBe("clube_sessao=y");
});

test.each([
  ["outro site", { Origin: "http://outro.test" }],
  ["outro endereço que contém o nosso", { Origin: "http://site.test.outro.test" }],
  ["origem oculta", { Origin: "null" }],
  ["nenhuma origem", {}],
])("com sessão, recusa escrita vinda de %s", async (_, headers) => {
  const api = stubApi(async () => Response.json({}));
  const response = await sessionPost(headers);
  expect(response.status).toBe(403);
  expect(api).not.toHaveBeenCalled();
});
