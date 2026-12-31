import { z } from "zod";

const KEY = "clube:pedido-sem-conta";

// Chave de envio do pedido que a pessoa quer acompanhar. Só é guardada quando ela toca em
// "Criar conta" ou "Entrar" na confirmação: em aparelho dividido, outro não herda o pedido.

export function readPendingClaim(): string | null {
  try {
    return z.uuidv4().safeParse(sessionStorage.getItem(KEY)).data ?? null;
  } catch {
    return null;
  }
}

export function savePendingClaim(idempotencyKey: string) {
  try {
    sessionStorage.setItem(KEY, idempotencyKey);
  } catch {}
}

export function clearPendingClaim() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
