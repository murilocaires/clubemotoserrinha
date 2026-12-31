import { type BookingReceipt, bookingReceiptSchema } from "@clube/contracts";

/** Prefixo de tudo o que o site guarda na aba. */
const PREFIX = "clube:";
const keyFor = (slug: string) => `${PREFIX}pedido:${slug}`;

// O navegador pode negar o armazenamento. Sem ele, só se perde a retomada ao recarregar.

export function readReceipt(slug: string): BookingReceipt | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(keyFor(slug)) ?? "null");
    return bookingReceiptSchema.safeParse(stored).data ?? null;
  } catch {
    return null;
  }
}

/** O recibo vem do schema, que descarta campo a mais: nome e telefone nunca chegam aqui. */
export function saveReceipt(slug: string, receipt: BookingReceipt) {
  try {
    sessionStorage.setItem(keyFor(slug), JSON.stringify(receipt));
  } catch {}
}

export function clearReceipt(slug: string) {
  try {
    sessionStorage.removeItem(keyFor(slug));
  } catch {}
}

/** Ao sair da conta, os pedidos não ficam para a próxima pessoa que usar o aparelho. */
export function clearTab() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(PREFIX)) sessionStorage.removeItem(key);
    }
  } catch {}
}
