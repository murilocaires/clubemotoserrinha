import type { CreateBooking } from "@clube/contracts";

/**
 * Mesmos dados, mesma chave: repetir um envio cuja resposta se perdeu não cria outro pedido.
 * Qualquer dado diferente, inclusive o total, exige chave nova.
 */
export function createIdempotencyKeys(generate: () => string = () => crypto.randomUUID()) {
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
