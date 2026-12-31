import type { Login } from "@clube/contracts";
import type { Database } from "@clube/db";
import { HttpError } from "../../errors.ts";
import { hashIp, hashValue } from "../bookings/ip.ts";
import { verifyPassword } from "./password.ts";
import { type CurrentUser, createSession } from "./session.ts";

const WINDOW_MS = 15 * 60_000;
export const MAX_ATTEMPTS = 5;
export const MAX_ATTEMPTS_PER_IP = 30;

const wrongCredentials = () => new HttpError(401, "UNAUTHENTICATED", "E-mail ou senha incorretos.");

interface Context {
  now: Date;
  ip: string;
  hashSecret: string;
}

export async function login(
  db: Database,
  { email, password }: Login,
  { now, ip, hashSecret }: Context,
): Promise<{ user: CurrentUser; token: string }> {
  const ipHash = hashIp(ip, hashSecret);
  const emailHash = hashValue(email, hashSecret);
  await registerAttempt(db, { emailHash, ipHash, createdAt: now });

  const user = await db.user.findUnique({ where: { email, isActive: true } });
  if (!(await verifyPassword(user?.passwordHash, password)) || !user) throw wrongCredentials();
  await db.loginAttempt.deleteMany({ where: { emailHash, ipHash } });
  const token = await db.$transaction(async (tx) => {
    // A senha pode ter sido redefinida durante a conferência: aí esta sessão não pode nascer.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
    const { id, passwordHash } = user;
    const current = await tx.user.findUnique({ where: { id, passwordHash, isActive: true } });
    if (!current) throw wrongCredentials();
    return createSession(tx, id, now);
  });
  return { user, token };
}

/** Conta antes de conferir a senha: tentativas simultâneas não passam juntas pelo limite. */
async function registerAttempt(
  db: Database,
  attempt: { emailHash: string; ipHash: string; createdAt: Date },
): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(3, hashtext(${attempt.ipHash}))`;
    const recent = await tx.loginAttempt.findMany({
      where: {
        ipHash: attempt.ipHash,
        createdAt: { gt: new Date(attempt.createdAt.getTime() - WINDOW_MS) },
      },
      select: { emailHash: true },
      take: MAX_ATTEMPTS_PER_IP,
    });
    const sameEmail = recent.filter(({ emailHash }) => emailHash === attempt.emailHash);
    if (sameEmail.length >= MAX_ATTEMPTS || recent.length >= MAX_ATTEMPTS_PER_IP) {
      throw new HttpError(
        429,
        "RATE_LIMITED",
        "Muitas tentativas. Espere 15 minutos e tente de novo.",
        { retryAfterSeconds: WINDOW_MS / 1000 },
      );
    }
    await tx.loginAttempt.create({ data: attempt });
  });
}
