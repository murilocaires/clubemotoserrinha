import type { Database } from "@clube/db";
import { hashPassword } from "./password.ts";

/** Cria a conta da equipe ou redefine a senha. `null` se o e-mail já é de um cliente. */
export async function saveStaff(
  db: Database,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<"created" | "reset" | null> {
  const existing = await db.user.findUnique({ where: { email }, select: { role: true } });
  if (existing?.role === "CUSTOMER") return null;
  const data = { name, passwordHash: await hashPassword(password), role: "ADMIN" } as const;
  const active = { ...data, isActive: true };
  await db.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email },
      create: { email, ...active },
      update: active,
    });
    // Redefinir a senha derruba quem estava dentro (RP-16).
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.auditLog.create({ data: entryFor(user.id, "staffSave") });
  });
  return existing ? "reset" : "created";
}

/** Tira o acesso de quem saiu da equipe. O histórico do que a pessoa fez continua. */
export async function disableStaff(db: Database, email: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email, role: "ADMIN", isActive: true } });
    if (!user) return false;
    await tx.user.update({ where: { id: user.id }, data: { isActive: false } });
    await tx.session.deleteMany({ where: { userId: user.id } });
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
