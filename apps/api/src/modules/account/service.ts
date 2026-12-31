import {
  type Account,
  type ListMyBookings,
  type MyBooking,
  PAGE_SIZE,
  todayInBahia,
  type UpdateAccount,
} from "@clube/contracts";
import type { Database, Prisma } from "@clube/db";
import { unauthenticated } from "../../access.ts";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { isLate } from "../admin-bookings/service.ts";
import { type Context, confirmPassword } from "../auth/service.ts";
import { type CurrentUser, lockActiveUser } from "../auth/session.ts";

/** Tempo para criar a conta depois de pedir sem ela. */
const CLAIM_WINDOW_MS = 24 * 3600_000;
const CURRENT_LIMIT = 50;

export async function getAccount(db: Database, id: string): Promise<Account> {
  const user = await db.user.findUnique({
    where: { id, isActive: true },
    select: { name: true, email: true, phone: true },
  });
  if (!user) throw unauthenticated();
  return { ...user, phone: user.phone ?? "" };
}

export async function updateAccount(
  db: Database,
  user: CurrentUser,
  { name, phone, password }: UpdateAccount,
  context: Context,
): Promise<Account> {
  const { id } = user;
  const phoneChanged = (await getAccount(db, id)).phone !== phone;
  // Quem acha a conta aberta não leva para outro número o link de nova senha.
  if (phoneChanged) {
    if (!password) {
      const message = "Digite sua senha.";
      throw new HttpError(400, "INVALID_INPUT", message, { fields: { password: message } });
    }
    await confirmPassword(db, user, password, context);
  }
  await db.$transaction(async (tx) => {
    if (!(await lockActiveUser(tx, id))) throw unauthenticated();
    await tx.user.update({ where: { id }, data: { name, phone } });
    if (phoneChanged) await tx.passwordReset.deleteMany({ where: { userId: id } });
  });
  return getAccount(db, id);
}

const fields = {
  id: true,
  code: true,
  status: true,
  startDate: true,
  endDate: true,
  months: true,
  weeks: true,
  dailies: true,
  totalCents: true,
  createdAt: true,
  model: { select: { name: true, imageUrl: true } },
  bike: { select: { plate: true } },
} satisfies Prisma.BookingSelect;

function toMyBooking(
  { model, bike, ...row }: Prisma.BookingGetPayload<{ select: typeof fields }>,
  today: string,
): MyBooking {
  const { status } = row;
  const endDate = fromDatabaseDate(row.endDate);
  const isExpired = (status === "PENDING" || status === "CONFIRMED") && endDate <= today;
  return {
    ...row,
    modelName: model.name,
    imageUrl: model.imageUrl,
    plate: status === "ACTIVE" || status === "COMPLETED" ? (bike?.plate ?? null) : null,
    startDate: fromDatabaseDate(row.startDate),
    endDate,
    isLate: isLate(status, endDate, today),
    isExpired,
    canCancel: status === "PENDING" && !isExpired,
    createdAt: row.createdAt.toISOString(),
  };
}

const currentWhere = (today: string) =>
  ({
    OR: [
      { status: "ACTIVE" },
      { status: { in: ["PENDING", "CONFIRMED"] }, endDate: { gt: toDatabaseDate(today) } },
    ],
  }) satisfies Prisma.BookingWhereInput;

export async function listMyBookings(
  db: Database,
  customerId: string,
  page: number,
  now: Date,
): Promise<ListMyBookings> {
  const today = todayInBahia(now);
  const isCurrent = currentWhere(today);
  const past = { customerId, NOT: isCurrent };
  const [currentRows, pastRows, pastTotal] = await db.$transaction([
    db.booking.findMany({
      where: { customerId, ...isCurrent },
      select: fields,
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
      take: CURRENT_LIMIT,
    }),
    db.booking.findMany({
      where: past,
      select: fields,
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.booking.count({ where: past }),
  ]);
  return {
    current: currentRows.map((row) => toMyBooking(row, today)),
    past: pastRows.map((row) => toMyBooking(row, today)),
    pastTotal,
  };
}

const notFound = () => new HttpError(404, "NOT_FOUND", "Reserva não encontrada.");

/** A de outra pessoa responde igual à que não existe. */
export async function getMyBooking(
  db: Pick<Database, "booking">,
  customerId: string,
  id: string,
  now: Date,
): Promise<MyBooking> {
  const row = await db.booking.findUnique({ where: { id, customerId }, select: fields });
  if (!row) throw notFound();
  return toMyBooking(row, todayInBahia(now));
}

/** Só enquanto a equipe não respondeu (RP-24). */
export async function cancelMyBooking(db: Database, customerId: string, id: string, now: Date) {
  return db.$transaction(async (tx) => {
    // A mesma trava da equipe: confirmar e cancelar juntos passam um por vez.
    await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id}::uuid FOR UPDATE`;
    const booking = await getMyBooking(tx, customerId, id, now);
    if (!booking.canCancel) {
      throw new HttpError(
        409,
        "CONFLICT",
        "Este pedido já mudou de situação e não pode ser cancelado por aqui. Fale com a equipe.",
      );
    }
    await tx.booking.update({ where: { id }, data: { status: "CANCELLED" } });
    await tx.auditLog.create({
      data: {
        userId: customerId,
        action: "cancel",
        entity: "BOOKING",
        entityId: id,
        changes: { before: booking.status, status: "CANCELLED", plate: null },
        createdAt: now,
      },
    });
    return getMyBooking(tx, customerId, id, now);
  });
}

/** Liga à conta o pedido que a pessoa acabou de fazer sem ela (RP-23). Repetir é inofensivo. */
export async function claimBooking(
  db: Database,
  customerId: string,
  idempotencyKey: string,
  now: Date,
): Promise<void> {
  await db.$transaction(async (tx) => {
    if (!(await lockActiveUser(tx, customerId))) throw unauthenticated();
    const { count } = await tx.booking.updateMany({
      where: {
        idempotencyKey,
        createdAt: { gt: new Date(now.getTime() - CLAIM_WINDOW_MS) },
        OR: [{ customerId: null }, { customerId }],
      },
      data: { customerId },
    });
    if (count > 0) return;
    throw new HttpError(
      404,
      "NOT_FOUND",
      "Não dá mais para trazer este pedido para a conta. Ele continua valendo: a equipe responde pelo WhatsApp.",
    );
  });
}

/**
 * Excluir a conta (RP-27). A linha fica, sem nada que diga de quem era, porque o histórico de
 * mudanças aponta para ela. A locação feita segue com o contato até vencer o prazo (RP-26).
 */
export async function deleteAccount(db: Database, id: string, now: Date): Promise<void> {
  await db.$transaction(async (tx) => {
    // Quem estiver pedindo com esta conta agora espera; o pedido aparece na conferência abaixo.
    if (!(await lockActiveUser(tx, id))) throw unauthenticated();
    const open = await tx.booking.count({
      where: { customerId: id, ...currentWhere(todayInBahia(now)) },
    });
    if (open > 0) {
      throw new HttpError(
        409,
        "CONFLICT",
        "Você tem reserva em aberto. Cancele o pedido ou espere a locação terminar para excluir a conta.",
      );
    }
    await tx.booking.updateMany({
      where: { customerId: id, status: { not: "COMPLETED" } },
      data: { customerName: null, customerPhone: null },
    });
    await tx.booking.updateMany({ where: { customerId: id }, data: { customerId: null } });
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.passwordReset.deleteMany({ where: { userId: id } });
    await tx.user.update({
      where: { id },
      data: {
        name: "Conta excluída",
        email: `excluida-${id}`,
        phone: null,
        passwordHash: "",
        isActive: false,
      },
    });
  });
}
