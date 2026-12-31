import { bookingReceiptSchema, claimBookingSchema } from "@clube/contracts";
import type { z } from "zod";

const KEY = "clube:pedido-sem-conta";
const pendingClaimSchema = claimBookingSchema.extend({ receipt: bookingReceiptSchema });
export type PendingClaim = z.infer<typeof pendingClaimSchema>;

// Pedido que a pessoa quer acompanhar, guardado quando ela toca em "Criar conta" ou "Entrar" na
// confirmação. Em aparelho dividido pode sobrar para outra pessoa: a tela pergunta antes de ligar.

export function readPendingClaim(): PendingClaim | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return pendingClaimSchema.safeParse(stored).data ?? null;
  } catch {
    return null;
  }
}

export function savePendingClaim(claim: PendingClaim) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(claim));
  } catch {}
}

export function clearPendingClaim() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
