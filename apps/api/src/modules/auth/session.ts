import { createHash, randomBytes } from "node:crypto";
import type { UserRole } from "@clube/contracts";
import type { Database, DatabaseClient } from "@clube/db";

export const SESSION_COOKIE = "clube_sessao";
const SESSION_SECONDS = 7 * 24 * 3600;

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function readToken(cookieHeader: string | undefined): string | undefined {
  return new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([\\w-]+)`).exec(cookieHeader ?? "")?.[1];
}

export function sessionCookie(token: string | null, secure: boolean): string {
  const maxAge = token ? SESSION_SECONDS : 0;
  const base = `${SESSION_COOKIE}=${token ?? ""}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
  return secure ? `${base}; Secure` : base;
}

/** Sempre um token novo: um cookie plantado antes do login não vira sessão. */
export async function createSession(db: DatabaseClient, userId: string, now: Date) {
  const token = randomBytes(32).toString("base64url");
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
