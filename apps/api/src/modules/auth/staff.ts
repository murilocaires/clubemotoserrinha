import type { CreateStaff, StaffLink, StaffMember, UpdateStaff } from "@clube/contracts";
import { type Database, type DatabaseClient, isUniqueViolation } from "@clube/db";
import { HttpError, unauthenticated } from "../../errors.ts";
import { hashPassword } from "./password.ts";
import { issuePasswordLink } from "./password-link.ts";
import { newToken } from "./session.ts";

const isStaff = { role: { not: "CUSTOMER" } } as const;

/** Muda o acesso. Quem sai perde na hora as sessões e o link de senha que ainda valia. */
async function setAccess(
  tx: DatabaseClient,
  userId: string,
  data: { isActive: boolean; role?: StaffMember["role"] },
) {
  await tx.user.update({ where: { id: userId }, data });
  if (data.isActive) return;
  await tx.session.deleteMany({ where: { userId } });
  await tx.passwordReset.deleteMany({ where: { userId } });
}

/** Cria um administrador ou redefine a senha de quem já é da equipe, sem mudar o papel. `null` se o e-mail já é de um cliente. */
export async function saveStaff(
  db: Database,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<"created" | "reset" | null> {
  const existing = await db.user.findUnique({ where: { email }, select: { role: true } });
  if (existing?.role === "CUSTOMER") return null;
  const active = { name, passwordHash: await hashPassword(password), isActive: true };
  await db.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email },
      create: { email, role: "ADMIN", ...active },
      update: active,
    });
    // Redefinir a senha derruba quem estava dentro (RP-16).
    await tx.session.deleteMany({ where: { userId: user.id } });
    // Um link enviado antes não desfaz a senha nova.
    await tx.passwordReset.deleteMany({ where: { userId: user.id } });
    await tx.auditLog.create({ data: entryFor(user.id, "staffSave") });
  });
  return existing ? "reset" : "created";
}

/** Tira o acesso de quem saiu da equipe. O histórico do que a pessoa fez continua. */
export async function disableStaff(db: Database, email: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email, ...isStaff, isActive: true } });
    if (!user) return false;
    await setAccess(tx, user.id, { isActive: false });
    await tx.auditLog.create({ data: entryFor(user.id, "staffDisable") });
    return true;
  });
}

/** Feito por comando no servidor, sem ninguém logado: a própria conta assina o registro. */
const entryFor = (userId: string, action: string) => ({
  userId,
  action,
  entity: "USER",
  entityId: userId,
  changes: {},
  createdAt: new Date(),
});

export async function listStaff(db: Database, userId: string): Promise<{ items: StaffMember[] }> {
  const rows = await db.user.findMany({
    where: isStaff,
    select: { id: true, name: true, email: true, role: true, isActive: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }, { id: "asc" }],
  });
  return {
    items: rows.flatMap(({ role, ...row }) =>
      role === "CUSTOMER" ? [] : [{ ...row, role, isSelf: row.id === userId }],
    ),
  };
}

interface Context {
  userId: string;
  now: Date;
}

/**
 * Uma mudança de acesso por vez, e só de quem continua administrador: sem isso, dois que se
 * tiram ao mesmo tempo deixariam a loja sem nenhum.
 */
async function lockTeam(tx: DatabaseClient, userId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(5, 0)`;
  const actor = await tx.user.findUnique({ where: { id: userId, role: "ADMIN", isActive: true } });
  if (!actor) throw unauthenticated();
}

async function findOther(tx: DatabaseClient, id: string, userId: string) {
  const member = await tx.user.findUnique({ where: { id, ...isStaff } });
  if (!member) throw new HttpError(404, "NOT_FOUND", "Pessoa não encontrada.");
  if (id === userId) {
    throw new HttpError(409, "CONFLICT", "Seu próprio acesso só outro administrador pode mudar.");
  }
  return member;
}

const emailInUse = () => {
  const message = "Este e-mail já tem conta, da equipe ou de cliente. Use outro.";
  return new HttpError(409, "CONFLICT", message, { fields: { email: message } });
};

/** A conta nasce sem senha conhecida: a pessoa cria a dela pelo link (RP-32). */
export async function createStaff(
  db: Database,
  { name, email, role }: Omit<CreateStaff, "password">,
  { userId, now }: Context,
): Promise<StaffLink> {
  const passwordHash = await hashPassword(newToken());
  try {
    return await db.$transaction(async (tx) => {
      await lockTeam(tx, userId);
      const { id } = await tx.user.create({ data: { name, email, role, passwordHash } });
      const entry = { userId, action: "staffCreate", entity: "USER", entityId: id };
      await tx.auditLog.create({
        data: { ...entry, changes: { after: { role } }, createdAt: now },
      });
      return { token: await issuePasswordLink(tx, id, now), name };
    });
  } catch (error) {
    throw isUniqueViolation(error) ? emailInUse() : error;
  }
}

export async function updateStaff(
  db: Database,
  id: string,
  { role, isActive, expected }: Omit<UpdateStaff, "password">,
  { userId, now }: Context,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await lockTeam(tx, userId);
    const member = await findOther(tx, id, userId);
    if (member.role !== expected.role || member.isActive !== expected.isActive) {
      const message = "O acesso desta pessoa mudou há pouco. Confira e tente de novo.";
      throw new HttpError(409, "CONFLICT", message);
    }
    if (member.role === role && member.isActive === isActive) return;
    await setAccess(tx, id, { role, isActive });
    const wasChanged = member.isActive !== isActive;
    const action = wasChanged ? (isActive ? "staffEnable" : "staffDisable") : "staffRole";
    const changes = { before: { role: member.role }, after: { role } };
    const entry = { userId, action, entity: "USER", entityId: id };
    await tx.auditLog.create({ data: { ...entry, changes, createdAt: now } });
  });
}

export async function createStaffLink(
  db: Database,
  id: string,
  { userId, now }: Context,
): Promise<StaffLink> {
  return db.$transaction(async (tx) => {
    await lockTeam(tx, userId);
    const { name, isActive } = await findOther(tx, id, userId);
    if (!isActive) {
      throw new HttpError(409, "CONFLICT", "Devolva o acesso desta pessoa antes de gerar o link.");
    }
    const entry = { userId, action: "passwordLink", entity: "USER", entityId: id };
    await tx.auditLog.create({ data: { ...entry, changes: {}, createdAt: now } });
    return { token: await issuePasswordLink(tx, id, now), name };
  });
}
