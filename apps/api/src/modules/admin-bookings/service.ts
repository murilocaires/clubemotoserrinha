import {
  type AdminBooking,
  type AdminBookingDetail,
  type AdminOverview,
  BOOKING_ACTIONS,
  type BookingAction,
  type BookingStatus,
  bookingStatusSchema,
  type ChangeBooking,
  PAGE_SIZE,
  todayInBahia,
} from "@clube/contracts";
import { type Database, type DatabaseClient, isBikeConflict, type Prisma } from "@clube/db";
import { z } from "zod";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { authorName } from "../audit/service.ts";
import { hashToken, newToken } from "../auth/session.ts";
import { freeBikeWhere } from "../catalog/service.ts";

const listFields = {
  id: true,
  code: true,
  status: true,
  startDate: true,
  endDate: true,
  totalCents: true,
  customerName: true,
  customerPhone: true,
  createdAt: true,
  model: { select: { name: true } },
  bike: { select: { plate: true } },
} satisfies Prisma.BookingSelect;

type Row = Prisma.BookingGetPayload<{ select: typeof listFields }>;

/** Devolver no próprio dia combinado não é atraso. */
export const isLate = (status: BookingStatus, endDate: string, today: string) =>
  status === "ACTIVE" && endDate < today;

function toAdminBooking(row: Row, today: string): AdminBooking {
  const { model, bike, startDate, endDate, createdAt, ...fields } = row;
  const end = fromDatabaseDate(endDate);
  return {
    ...fields,
    modelName: model.name,
    plate: bike?.plate ?? null,
    startDate: fromDatabaseDate(startDate),
    endDate: end,
    isLate: isLate(row.status, end, today),
    createdAt: createdAt.toISOString(),
  };
}

/** Pendente: quem espera há mais tempo primeiro. O resto: retirada mais recente primeiro. */
const orderFor = (status?: BookingStatus): Prisma.BookingOrderByWithRelationInput[] =>
  status === "PENDING"
    ? [{ createdAt: "asc" }, { id: "asc" }]
    : [{ startDate: "desc" }, { id: "desc" }];

export async function listBookings(
  db: Database,
  { status, page }: { status?: BookingStatus | undefined; page: number },
  now: Date,
) {
  const where = status ? { status } : {};
  const [rows, total] = await db.$transaction([
    db.booking.findMany({
      where,
      select: listFields,
      orderBy: orderFor(status),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.booking.count({ where }),
  ]);
  const today = todayInBahia(now);
  return { items: rows.map((row) => toAdminBooking(row, today)), total };
}

const OVERVIEW_LIMIT = 50;

export async function getOverview(db: Database, now: Date): Promise<AdminOverview> {
  const today = todayInBahia(now);
  const date = toDatabaseDate(today);
  const pickUps = { status: "CONFIRMED", startDate: { lte: date } } as const;
  const returns = { status: "ACTIVE", endDate: { lte: date } } as const;
  const [pending, todayRows, pendingCount, pickUpsToday, returnsToday, active] =
    await db.$transaction([
      db.booking.findMany({
        where: { status: "PENDING" },
        select: listFields,
        orderBy: orderFor("PENDING"),
        take: 5,
      }),
      db.booking.findMany({
        where: { OR: [pickUps, returns] },
        select: listFields,
        orderBy: [{ endDate: "asc" }, { id: "asc" }],
        take: OVERVIEW_LIMIT,
      }),
      db.booking.count({ where: { status: "PENDING" } }),
      db.booking.count({ where: pickUps }),
      db.booking.count({ where: returns }),
      db.booking.count({ where: { status: "ACTIVE" } }),
    ]);
  return {
    counts: { pending: pendingCount, pickUpsToday, returnsToday, active },
    pending: pending.map((row) => toAdminBooking(row, today)),
    today: todayRows.map((row) => toAdminBooking(row, today)),
  };
}

const notFound = () => new HttpError(404, "NOT_FOUND", "Pedido não encontrado.");

/** Motivo para não deixar agora, além do estado (RP-18). `null` quando pode. */
function dateBlock(
  action: BookingAction,
  { startDate, endDate }: { startDate: Date; endDate: Date },
  today: string,
): string | null {
  if ((action === "confirm" || action === "swap") && fromDatabaseDate(endDate) <= today) {
    return "O período deste pedido já passou.";
  }
  if (action === "pickUp") {
    if (fromDatabaseDate(startDate) > today) return "A retirada só começa na data combinada.";
    if (fromDatabaseDate(endDate) <= today) return "O período desta reserva já passou.";
  }
  return null;
}

const auditChangesSchema = z.object({
  status: bookingStatusSchema,
  plate: z.string().nullable(),
});

export async function getBooking(
  db: DatabaseClient,
  id: string,
  now: Date,
): Promise<AdminBookingDetail> {
  const row = await db.booking.findUnique({
    where: { id },
    select: {
      ...listFields,
      modelId: true,
      bikeId: true,
      customerId: true,
      dailyCents: true,
      weeklyCents: true,
      monthlyCents: true,
      months: true,
      weeks: true,
      dailies: true,
    },
  });
  if (!row) throw notFound();
  const { modelId, bikeId, dailyCents, weeklyCents, monthlyCents, months, weeks, dailies } = row;
  const today = todayInBahia(now);

  const actions = Object.entries(BOOKING_ACTIONS).flatMap(([name, { from }]) => {
    const action = name as BookingAction;
    const allowed = (from as readonly BookingStatus[]).includes(row.status);
    return allowed && !dateBlock(action, row, today) ? [action] : [];
  });
  const [freeBikes, others, logs] = await Promise.all([
    actions.includes("confirm") || actions.includes("swap")
      ? db.bike.findMany({
          where: { modelId, ...freeBikeWhere(row, today, id) },
          select: { id: true, plate: true },
          orderBy: { plate: "asc" },
        })
      : [],
    row.customerPhone
      ? db.booking.findMany({
          where: { customerPhone: row.customerPhone, id: { not: id } },
          select: listFields,
          orderBy: orderFor(),
          take: 10,
        })
      : [],
    db.auditLog.findMany({
      where: { entity: "BOOKING", entityId: id },
      select: {
        id: true,
        changes: true,
        createdAt: true,
        user: { select: { name: true, role: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
  ]);

  return {
    ...pickListFields(row, today),
    rates: { dailyCents, weeklyCents, monthlyCents },
    months,
    weeks,
    dailies,
    actions,
    freeBikes: freeBikes.map((bike) => ({ ...bike, isCurrent: bike.id === bikeId })),
    hasAccount: row.customerId !== null,
    otherBookings: others.map((other) => toAdminBooking(other, today)),
    history: logs.map((log) => ({
      id: log.id,
      ...auditChangesSchema.parse(log.changes),
      userName: authorName(log.user),
      createdAt: log.createdAt.toISOString(),
    })),
  };
}

function pickListFields(row: Row, today: string): AdminBooking {
  const { id, code, status, startDate, endDate, totalCents, model, bike, createdAt } = row;
  const { customerName, customerPhone } = row;
  return toAdminBooking(
    {
      id,
      code,
      status,
      startDate,
      endDate,
      totalCents,
      customerName,
      customerPhone,
      createdAt,
      model,
      bike,
    },
    today,
  );
}

const bikeTaken = () =>
  new HttpError(
    409,
    "BIKE_UNAVAILABLE",
    "Esta moto não está mais livre nesse período. Escolha outra.",
  );

export async function changeBooking(
  db: Database,
  id: string,
  change: ChangeBooking,
  { userId, now }: { userId: string; now: Date },
): Promise<AdminBookingDetail> {
  const { from, to } = BOOKING_ACTIONS[change.action];
  const today = todayInBahia(now);
  try {
    return await db.$transaction(async (tx) => {
      // Trava o pedido antes de ler: ações simultâneas passam uma por vez e cada uma vê a anterior.
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id}::uuid FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id },
        select: { status: true, modelId: true, bikeId: true, startDate: true, endDate: true },
      });
      if (!booking) throw notFound();
      if (!(from as readonly BookingStatus[]).includes(booking.status)) {
        throw new HttpError(409, "CONFLICT", "Este pedido já mudou de situação. Confira de novo.");
      }
      const block = dateBlock(change.action, booking, today);
      if (block) throw new HttpError(409, "CONFLICT", block);

      let { bikeId } = booking;
      if ("bikeId" in change) {
        if (change.bikeId === bikeId) {
          throw new HttpError(409, "CONFLICT", "A reserva já está com esta moto.");
        }
        // Trava a unidade: quem a põe em manutenção ao mesmo tempo espera.
        await tx.$queryRaw`SELECT id FROM "Bike" WHERE id = ${change.bikeId}::uuid FOR UPDATE`;
        const where = { ...freeBikeWhere(booking, today, id), modelId: booking.modelId };
        const free = await tx.bike.findFirst({ where: { AND: [{ id: change.bikeId }, where] } });
        if (!free) throw bikeTaken();
        bikeId = free.id;
      }
      const bike = bikeId ? await tx.bike.findUnique({ where: { id: bikeId } }) : null;
      if (change.action === "pickUp" && bike?.status !== "AVAILABLE") {
        throw new HttpError(
          409,
          "BIKE_UNAVAILABLE",
          "Esta moto está em manutenção. Troque a moto da reserva para entregar.",
        );
      }

      await tx.booking.update({ where: { id }, data: { status: to, bikeId } });
      await tx.auditLog.create({
        data: {
          userId,
          action: change.action,
          entity: "BOOKING",
          entityId: id,
          changes: { before: booking.status, status: to, plate: bike ? bike.plate : null },
          createdAt: now,
        },
      });
      return getBooking(tx, id, now);
    });
  } catch (error) {
    if (!isBikeConflict(error)) throw error;
    if (change.action === "pickUp") {
      throw new HttpError(
        409,
        "BIKE_UNAVAILABLE",
        "Esta moto ainda não voltou da locação anterior. Receba-a ou troque a moto da reserva.",
      );
    }
    throw bikeTaken();
  }
}

const PASSWORD_LINK_MS = 24 * 3600_000;

/** Link de nova senha para a equipe enviar (RP-25). Vai ao WhatsApp da conta, não ao do pedido. */
export async function createPasswordLink(
  db: Database,
  id: string,
  { userId, now }: { userId: string; now: Date },
) {
  const booking = await db.booking.findUnique({
    where: { id },
    select: { customer: { select: { id: true, name: true, phone: true, role: true } } },
  });
  if (!booking) throw notFound();
  const { customer } = booking;
  if (customer?.role !== "CUSTOMER" || !customer.phone) {
    throw new HttpError(409, "CONFLICT", "Este pedido não está ligado a uma conta de cliente.");
  }
  const token = newToken();
  const expiresAt = new Date(now.getTime() + PASSWORD_LINK_MS);
  await db.$transaction([
    // Só o último link vale.
    db.passwordReset.deleteMany({ where: { userId: customer.id } }),
    db.passwordReset.create({
      data: { tokenHash: hashToken(token), userId: customer.id, expiresAt },
    }),
    db.auditLog.create({
      data: {
        userId,
        action: "passwordLink",
        entity: "USER",
        entityId: customer.id,
        changes: {},
        createdAt: now,
      },
    }),
  ]);
  return { token, name: customer.name, phone: customer.phone };
}
