import type { DatabaseClient } from "@clube/db";
import { hashToken, newToken } from "./session.ts";

const PASSWORD_LINK_MS = 24 * 3600_000;

/** Código do link de nova senha: uso único, e só o último vale. O banco guarda só o resumo dele. */
export async function issuePasswordLink(tx: DatabaseClient, userId: string, now: Date) {
  const token = newToken();
  await tx.passwordReset.deleteMany({ where: { userId } });
  const expiresAt = new Date(now.getTime() + PASSWORD_LINK_MS);
  await tx.passwordReset.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  return token;
}
