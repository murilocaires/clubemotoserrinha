import {
  type AdminBooking,
  type AdminBookingDetail,
  type AdminOverview,
  BOOKING_ACTIONS,
  type BookingAction,
  type BookingStatus,
  bookingStatusSchema,
  type ChangeBooking,
  type LatestBooking,
  PAGE_SIZE,
  rentalPeriodSchema,
  todayInBahia,
  type UpdateContact,
} from "@clube/contracts";
import { type Database, type DatabaseClient, isBikeConflict, type Prisma } from "@clube/db";
import { z } from "zod";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { transact } from "../../transaction.ts";
import { authorName } from "../audit/service.ts";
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

/** O período passou sem confirmação ou sem retirada. */
export const isExpired = (status: BookingStatus, endDate: string, today: string) =>
  (status === "PENDING" || status === "CONFIRMED") && endDate <= today;

/** Esperando resposta de verdade: o vencido não esconde os novos. */
const waiting = (today: string) =>
  ({
    status: "PENDING",
    endDate: { gt: toDatabaseDate(today) },
  }) satisfies Prisma.BookingWhereInput;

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
    isExpired: isExpired(row.status, end, today),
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
  const today = todayInBahia(now);
  const where = status === "PENDING" ? waiting(today) : status ? { status } : {};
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
  return { items: rows.map((row) => toAdminBooking(row, today)), total };
}

/** O pedido mais novo à espera de resposta: o painel aberto compara com o último que viu (RP-33). */
export async function getLatest(db: Database, now: Date): Promise<LatestBooking> {
  const row = await db.booking.findFirst({
    where: waiting(todayInBahia(now)),
    select: { id: true, createdAt: true, model: { select: { name: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  if (!row) return { latest: null };
  const { id, model, createdAt } = row;
  return { latest: { id, modelName: model.name, createdAt: createdAt.toISOString() } };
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
        where: waiting(today),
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
      db.booking.count({ where: waiting(today) }),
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

export const bookingNotFound = () => new HttpError(404, "NOT_FOUND", "Pedido não encontrado.");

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

const hasContact = (row: { customerName: string | null; customerPhone: string | null }) =>
  row.customerName !== null || row.customerPhone !== null;

/** Por que o contato não pode ser apagado ainda (RP-28). `null` quando pode. */
function eraseBlock(
  { status, endDate }: { status: BookingStatus; endDate: Date },
  today: string,
): string | null {
  if (status === "COMPLETED") return "O contato de uma locação feita fica guardado por 5 anos.";
  const isOver = status === "DECLINED" || status === "CANCELLED";
  if (isOver || isExpired(status, fromDatabaseDate(endDate), today)) return null;
  return "Este pedido está em aberto. Encerre-o antes de apagar o contato.";
}

const auditChangesSchema = z.object({
  status: bookingStatusSchema,
  plate: z.string().nullable(),
  dates: z.object({ after: rentalPeriodSchema.extend({ totalCents: z.int() }) }).optional(),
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
  if (!row) throw bookingNotFound();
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
        action: true,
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
    canEraseContact: hasContact(row) && !eraseBlock(row, today),
    otherBookings: others.map((other) => toAdminBooking(other, today)),
    history: logs.map(({ id, action, changes, user, createdAt }) => {
      const { dates, ...change } = auditChangesSchema.parse(changes);
      return {
        id,
        action,
        ...change,
        dates: dates?.after ?? null,
        userName: authorName(user),
        createdAt: createdAt.toISOString(),
      };
    }),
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

export const bikeTaken = () =>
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
    return await transact(db, async (tx) => {
      // Trava o pedido antes de ler: ações simultâneas passam uma por vez e cada uma vê a anterior.
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id}::uuid FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id },
        select: { status: true, modelId: true, bikeId: true, startDate: true, endDate: true },
      });
      if (!booking) throw bookingNotFound();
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

      await tx.booking.update({
        where: { id },
        data: { status: to, bikeId, ...(change.action === "return" && { returnedAt: now }) },
      });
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

/** Corrige o contato ou, com `null`, apaga a pedido da pessoa (RP-28). O histórico não leva o dado. */
export async function changeContact(
  db: Database,
  id: string,
  contact: UpdateContact | null,
  { userId, now }: { userId: string; now: Date },
): Promise<AdminBookingDetail> {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id}::uuid FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: { status: true, endDate: true, customerName: true, customerPhone: true },
    });
    if (!booking) throw bookingNotFound();
    const block = hasContact(booking)
      ? !contact && eraseBlock(booking, todayInBahia(now))
      : "O contato deste pedido já foi apagado.";
    if (block) throw new HttpError(409, "CONFLICT", block);

    await tx.booking.update({
      where: { id },
      data: { customerName: contact?.name ?? null, customerPhone: contact?.phone ?? null },
    });
    const { status } = booking;
    await tx.auditLog.create({
      data: {
        userId,
        action: contact ? "contactUpdate" : "contactErase",
        entity: "BOOKING",
        entityId: id,
        changes: { before: status, status, plate: null },
        createdAt: now,
      },
    });
    return getBooking(tx, id, now);
  });
}
