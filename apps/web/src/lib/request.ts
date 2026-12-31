const TIMEOUT_MS = 10_000;

/** O prazo cobre também a leitura do corpo. Lança erro em falha de rede, estouro ou corpo ilegível. */
export async function request(
  url: string,
  init: RequestInit,
  { cancel, timeoutMs = TIMEOUT_MS }: { cancel?: AbortSignal; timeoutMs?: number } = {},
) {
  // `AbortSignal.any` faria isto, mas falta em iPhones ainda em uso.
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  cancel?.addEventListener("abort", abort);
  try {
    const response = await fetch(url, { ...init, cache: "no-store", signal: controller.signal });
    if (response.status === 204) return { response, body: null };
    const body: unknown = await response.json().catch((error: unknown) => {
      // Um proxy pode recusar com HTML; aí o status basta. Em sucesso, sem corpo não há resposta.
      if (response.ok || controller.signal.aborted) throw error;
      return null;
    });
    return { response, body };
  } finally {
    clearTimeout(timer);
    cancel?.removeEventListener("abort", abort);
  }
}
