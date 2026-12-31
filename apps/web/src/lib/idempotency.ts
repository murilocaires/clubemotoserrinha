import type { CreateBooking } from "@clube/contracts";

/** UUID v4. `crypto.randomUUID` não existe fora de HTTPS, como ao abrir pelo IP da rede local. */
export function randomUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/**
 * Mesmos dados, mesma chave: repetir um envio cuja resposta se perdeu não cria outro pedido.
 * Qualquer dado diferente, inclusive o total, exige chave nova.
 */
export function createIdempotencyKeys(generate: () => string = randomUuid) {
  let last: { data: string; key: string } | null = null;
  return {
    keyFor(booking: Omit<CreateBooking, "idempotencyKey">): string {
      const data = JSON.stringify(booking);
      if (last?.data !== data) last = { data, key: generate() };
      return last.key;
    },
    /** Depois de uma recusa da chave, o próximo envio precisa de outra. */
    discard() {
      last = null;
    },
  };
}
