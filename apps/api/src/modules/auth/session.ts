import { createHash, randomBytes } from "node:crypto";
import type { UserRole } from "@clube/contracts";
import type { Database, DatabaseClient } from "@clube/db";

/** Com `__Host-` o navegador só aceita o cookie por HTTPS e deste endereço exato, sem subdomínio. */
const cookieName = (secure: boolean) => (secure ? "__Host-clube_sessao" : "clube_sessao");
const SESSION_SECONDS = 7 * 24 * 3600;

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function readToken(cookieHeader: string | undefined, secure: boolean): string | undefined {
  const prefix = `${cookieName(secure)}=`;
  const cookies = cookieHeader?.split(";").map((cookie) => cookie.trim());
  return cookies?.find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length) || undefined;
}

export function sessionCookie(token: string | null, secure: boolean): string {
  const maxAge = token ? SESSION_SECONDS : 0;
  const base = `${cookieName(secure)}=${token ?? ""}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
  return secure ? `${base}; Secure` : base;
}

/** 256 bits: não há como adivinhar. */
export const newToken = () => randomBytes(32).toString("base64url");

/** Sempre um token novo: um cookie plantado antes do login não vira sessão. */
export async function createSession(db: DatabaseClient, userId: string, now: Date) {
  const token = newToken();
  await db.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000),
    },
  });
  return token;
}

export async function findSessionUser(
  db: Database,
  token: string,
  now: Date,
): Promise<CurrentUser | null> {
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token), expiresAt: { gt: now }, user: { isActive: true } },
    select: { user: { select: { id: true, name: true, email: true, role: true } } },
  });
  return session?.user ?? null;
}

export const deleteSession = (db: Database, token: string) =>
  db.session.deleteMany({ where: { tokenHash: hashToken(token) } });

export const deleteOtherSessions = (db: DatabaseClient, userId: string, token: string) =>
  db.session.deleteMany({ where: { userId, tokenHash: { not: hashToken(token) } } });

/**
 * Segura a conta até o fim da transação: a exclusão dela não passa no meio. `NO KEY` deixa o
 * histórico ser gravado ao mesmo tempo; sem isso, cancelar e ligar um pedido se travariam.
 */
export async function lockActiveUser(tx: DatabaseClient, id: string): Promise<boolean> {
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT id FROM "User" WHERE id = ${id}::uuid AND "isActive" FOR NO KEY UPDATE`;
  return rows.length > 0;
}
