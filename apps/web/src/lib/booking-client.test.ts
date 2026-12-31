import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { checkAvailability, submitBooking } from "./booking-client";

const booking = {
  idempotencyKey: "3f0e8a52-6f3c-4b7e-9d55-0b1f5f2f7a10",
  bikeModelSlug: "moto",
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  name: "Ana",
  phone: "+5575900000000",
  expectedTotalCents: 30000,
};
const rates = { dailyCents: 6500, weeklyCents: null, monthlyCents: null };
const error = (code: string) => ({ code, message: "Mensagem da api", requestId: "1" });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const respond = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", async () => Response.json(body, { status }));

/** Rede que nunca responde, mas obedece ao cancelamento. */
const hang = () =>
  vi.stubGlobal(
    "fetch",
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
  );

test.each([
  [404, error("NOT_FOUND"), { kind: "unavailable" }],
  [409, error("BIKE_UNAVAILABLE"), { kind: "unavailable" }],
  [409, { ...error("PRICE_CHANGED"), rates }, { kind: "priceChanged", rates }],
  [409, error("IDEMPOTENCY_KEY_REUSED"), { kind: "rejected" }],
  [
    400,
    { ...error("INVALID_INPUT"), fields: { phone: "Ruim" } },
    { kind: "invalid", fields: { phone: "Ruim" } },
  ],
  [400, { ...error("INVALID_INPUT"), fields: { idempotencyKey: "Ruim" } }, { kind: "rejected" }],
  [429, error("RATE_LIMITED"), { kind: "rateLimited", message: "Mensagem da api" }],
  [502, error("INTERNAL"), { kind: "failed" }],
  [201, { code: "curto" }, { kind: "failed" }],
])("no envio, a resposta %i vira o estado certo", async (status, body, expected) => {
  respond(status, body);
  expect(await submitBooking(booking)).toEqual(expected);
});

test("desiste do envio depois de 10 segundos sem resposta", async () => {
  hang();
  const settled = vi.fn();
  const result = submitBooking(booking);
  result.then(settled);
  await vi.advanceTimersByTimeAsync(9_999);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toEqual({ kind: "failed" });
});

test("cancela a consulta quando as datas mudam, sem esperar o prazo", async () => {
  hang();
  const cancel = new AbortController();
  const result = checkAvailability("moto", booking, cancel.signal);
  cancel.abort();
  expect(await result).toEqual({ kind: "failed" });
});
