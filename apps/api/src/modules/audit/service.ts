import { type AuditEntry, auditEntrySchema, PAGE_SIZE, type UserRole } from "@clube/contracts";
import type { Database, Prisma } from "@clube/db";
import { z } from "zod";

const values = z.record(z.string(), z.unknown());
/** Pedido grava `{ before, status, plate, dates? }`; o resto grava `{ before, after }`. */
const bookingChanges = z
  .object({
    before: z.string().nullable(),
    status: z.string(),
    plate: z.string().nullable(),
    dates: z.object({ before: values, after: values }).optional(),
  })
  .transform(({ before, dates, ...after }) => ({
    before: { status: before, ...dates?.before },
    after: { ...after, ...dates?.after },
  }));
const fleetChanges = z.object({ before: values.default({}), after: values.default({}) });
const entity = auditEntrySchema.shape.entity;

/** O histórico não leva dado pessoal de cliente, nem o nome. */
export const authorName = ({ name, role }: { name: string; role: UserRole }) =>
  role === "CUSTOMER" ? "Cliente" : name;

/** O cliente trocar a própria senha fica registrado, mas não é mudança da equipe. */
const shown = {
  NOT: { entity: "USER", user: { role: "CUSTOMER" } },
} satisfies Prisma.AuditLogWhereInput;

export async function listAudit(db: Database, page: number) {
  const [logs, total] = await db.$transaction([
    db.auditLog.findMany({
      where: shown,
      include: { user: { select: { name: true, role: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.auditLog.count({ where: shown }),
  ]);

  const ids = logs.map(({ entityId }) => entityId);
  const where = { id: { in: ids } };
  const [bookings, models, bikes, users] = await Promise.all([
    db.booking.findMany({ where, select: { id: true, code: true } }),
    db.bikeModel.findMany({ where, select: { id: true, name: true } }),
    db.bike.findMany({ where, select: { id: true, plate: true } }),
    db.user.findMany({ where, select: { id: true, name: true, role: true } }),
  ]);
  const names = new Map([
    ...bookings.map(({ id, code }) => [id, code] as const),
    ...models.map(({ id, name }) => [id, name] as const),
    ...users.map(({ id, ...user }) => [id, authorName(user)] as const),
    ...bikes.map(({ id, plate }) => [id, plate] as const),
  ]);

  const items = logs.map((log): AuditEntry => {
    const schema = log.entity === "BOOKING" ? bookingChanges : fleetChanges;
    const { before, after }: z.infer<typeof fleetChanges> = schema.parse(log.changes);
    // O que foi excluído só tem nome no próprio registro.
    const recorded = before.name ?? before.plate ?? after.name ?? after.plate;
    return {
      id: log.id,
      userName: authorName(log.user),
      entity: entity.parse(log.entity),
      entityId: log.entityId,
      action: log.action,
      subject: names.get(log.entityId) ?? (typeof recorded === "string" ? recorded : null),
      exists: names.has(log.entityId),
      before,
      after,
      createdAt: log.createdAt.toISOString(),
    };
  });
  return { items, total };
}
