import {
  type ChangePassword,
  type CreatePasswordLink,
  type Login,
  MIN_PASSWORD_LENGTH,
  passwordTooShort,
  type Register,
  type ResetPassword,
  type UserRole,
} from "@clube/contracts";
import { type Database, isUniqueViolation } from "@clube/db";
import { HttpError, unauthenticated } from "../../errors.ts";
import { hashIp, hashValue } from "../bookings/ip.ts";
import { hashPassword, verifyPassword } from "./password.ts";
import { issuePasswordLink } from "./password-link.ts";
import {
  type CurrentUser,
  createSession,
  deleteOtherSessions,
  hashToken,
  lockActiveUser,
} from "./session.ts";

const WINDOW_MS = 15 * 60_000;
export const MAX_ATTEMPTS = 5;
export const MAX_ATTEMPTS_PER_IP = 30;

const wrongCredentials = () => new HttpError(401, "UNAUTHENTICATED", "E-mail ou senha incorretos.");

export interface Context {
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

const emailTaken = () => {
  const message = "Este e-mail já tem conta. Entre com ele.";
  return new HttpError(409, "CONFLICT", message, { fields: { email: message } });
};

/** O limite por IP também segura quem tenta descobrir quais e-mails têm conta. */
export async function register(
  db: Database,
  { password, ...data }: Register,
  { now, ip, hashSecret }: Context,
): Promise<{ user: CurrentUser; token: string }> {
  const emailHash = hashValue(data.email, hashSecret);
  await registerAttempt(db, { emailHash, ipHash: hashIp(ip, hashSecret), createdAt: now });

  const existing = await db.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) throw emailTaken();
  const passwordHash = await hashPassword(password);
  try {
    return await db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { ...data, passwordHash, role: "CUSTOMER" } });
      return { user, token: await createSession(tx, user.id, now) };
    });
  } catch (error) {
    throw isUniqueViolation(error) ? emailTaken() : error;
  }
}

/** Link de nova senha para a equipe enviar (RP-25). Vai ao WhatsApp da conta, não ao do pedido. */
export async function createPasswordLink(
  db: Database,
  target: CreatePasswordLink,
  { userId, now }: { userId: string; now: Date },
) {
  const noAccount = () => new HttpError(404, "NOT_FOUND", "Nenhuma conta de cliente encontrada.");
  const where =
    "email" in target ? { email: target.email } : { bookings: { some: { id: target.bookingId } } };
  const customer = await db.user.findFirst({
    where: { ...where, role: "CUSTOMER", isActive: true },
    select: { id: true },
  });
  if (!customer) throw noAccount();
  return db.$transaction(async (tx) => {
    // Um de cada vez, para só o último link valer.
    if (!(await lockActiveUser(tx, customer.id))) throw noAccount();
    const { id, name, phone } = await tx.user.findUniqueOrThrow({ where: { id: customer.id } });
    if (!phone) throw noAccount();
    const token = await issuePasswordLink(tx, id, now);
    const entry = { userId, action: "passwordLink", entity: "USER", entityId: id };
    await tx.auditLog.create({ data: { ...entry, changes: {}, createdAt: now } });
    return { token, name, phone };
  });
}

/** O contrato só conhece o mínimo do cliente; o da equipe é maior. */
function assertLongEnough(password: string, role: UserRole, field: string): void {
  if (password.length >= MIN_PASSWORD_LENGTH[role]) return;
  const message = passwordTooShort(role);
  throw new HttpError(400, "INVALID_INPUT", message, { fields: { [field]: message } });
}

/** Link enviado pela equipe (RP-25): vale uma vez e derruba todas as sessões. */
export async function resetPassword(
  db: Database,
  { token, password }: ResetPassword,
  now: Date,
): Promise<void> {
  const invalidLink = () =>
    new HttpError(409, "CONFLICT", "Este link já foi usado ou venceu. Peça outro à equipe.");
  const where = { tokenHash: hashToken(token), expiresAt: { gt: now } };
  // Antes do cálculo da senha, que é lento de propósito: código inventado não gasta o servidor.
  const found = await db.passwordReset.findUnique({
    where,
    select: { user: { select: { role: true } } },
  });
  if (!found) throw invalidLink();
  assertLongEnough(password, found.user.role, "password");
  const passwordHash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const reset = await tx.passwordReset.findUnique({ where, select: { userId: true } });
    if (!reset) throw invalidLink();
    const { userId } = reset;
    // Primeiro a conta, depois o link: a mesma ordem de quem gera outro link.
    if (!(await lockActiveUser(tx, userId))) throw invalidLink();
    // Quem usa o mesmo link ao mesmo tempo espera aqui e encontra o link já apagado.
    const { count } = await tx.passwordReset.deleteMany({ where });
    if (count === 0) throw invalidLink();
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId } });
    const entry = { userId, entity: "USER", entityId: userId, action: "password" };
    await tx.auditLog.create({ data: { ...entry, changes: {}, createdAt: now } });
  });
}

/** Derruba as outras sessões: quem trocou a senha porque ela vazou espera isso. */
export async function changePassword(
  db: Database,
  { id, email, role }: CurrentUser,
  { currentPassword, newPassword }: ChangePassword,
  { now, ip, hashSecret, token }: Context & { token: string },
): Promise<void> {
  assertLongEnough(newPassword, role, "newPassword");
  const ipHash = hashIp(ip, hashSecret);
  const emailHash = hashValue(email, hashSecret);
  await registerAttempt(db, { emailHash, ipHash, createdAt: now });

  const wrongPassword = () =>
    new HttpError(400, "INVALID_INPUT", "Confira a senha atual.", {
      fields: { currentPassword: "A senha atual não confere." },
    });
  const user = await db.user.findUnique({ where: { id, isActive: true } });
  if (!user) throw unauthenticated();
  if (!(await verifyPassword(user.passwordHash, currentPassword))) throw wrongPassword();
  const passwordHash = await hashPassword(newPassword);
  await db.$transaction(async (tx) => {
    // Só vale se ninguém redefiniu a senha durante a conferência.
    const where = { id, passwordHash: user.passwordHash };
    const { count } = await tx.user.updateMany({ where, data: { passwordHash } });
    if (count === 0) throw wrongPassword();
    await deleteOtherSessions(tx, id, token);
    // Um link pedido antes não desfaz a troca.
    await tx.passwordReset.deleteMany({ where: { userId: id } });
    const entry = { userId: id, entity: "USER", entityId: id, action: "password" };
    await tx.auditLog.create({ data: { ...entry, changes: {}, createdAt: now } });
  });
  await db.loginAttempt.deleteMany({ where: { emailHash, ipHash } });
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

/** Confere a senha de quem já entrou antes de algo sem volta. Conta no limite de tentativas. */
export async function confirmPassword(
  db: Database,
  { id, email }: CurrentUser,
  password: string,
  { now, ip, hashSecret }: Context,
): Promise<void> {
  const emailHash = hashValue(email, hashSecret);
  const ipHash = hashIp(ip, hashSecret);
  await registerAttempt(db, { emailHash, ipHash, createdAt: now });
  const user = await db.user.findUnique({ where: { id, isActive: true } });
  if (!user) throw unauthenticated();
  if (await verifyPassword(user.passwordHash, password)) {
    await db.loginAttempt.deleteMany({ where: { emailHash, ipHash } });
    return;
  }
  const message = "A senha não confere.";
  throw new HttpError(400, "INVALID_INPUT", message, { fields: { password: message } });
}
