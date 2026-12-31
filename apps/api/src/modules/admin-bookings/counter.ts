import {
  type CreateCounterBooking,
  countDays,
  type FreeBikes,
  periodErrors,
  quoteRental,
  type RentalPeriod,
  STAFF_LIMITS,
  todayInBahia,
} from "@clube/contracts";
import { type Database, type DatabaseClient, isBikeConflict, isUniqueViolation } from "@clube/db";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { transact } from "../../transaction.ts";
import { drawCode } from "../bookings/code.ts";
import { freeBikeWhere } from "../catalog/service.ts";
import { bikeTaken } from "./service.ts";

function toFreePeriod(period: RentalPeriod, now: Date) {
  const today = todayInBahia(now);
  const fields = periodErrors(period, today, STAFF_LIMITS);
  if (fields) throw new HttpError(400, "INVALID_INPUT", "Confira as datas.", { fields });
  const dates = {
    startDate: toDatabaseDate(period.startDate),
    endDate: toDatabaseDate(period.endDate),
  };
  return { dates, free: freeBikeWhere(dates, today) };
}

/** Motos que a equipe pode alugar na loja, mesmo de modelo fora do site. */
export async function listFreeBikes(
  db: Database,
  period: RentalPeriod,
  now: Date,
): Promise<FreeBikes> {
  const { free } = toFreePeriod(period, now);
  const models = await db.bikeModel.findMany({
    where: { bikes: { some: free } },
    select: {
      id: true,
      name: true,
      dailyCents: true,
      weeklyCents: true,
      monthlyCents: true,
      bikes: { where: free, select: { id: true, plate: true }, orderBy: { plate: "asc" } },
    },
    orderBy: [{ dailyCents: "asc" }, { id: "asc" }],
  });
  return { models: models.map(({ id, name, bikes, ...rates }) => ({ id, name, rates, bikes })) };
}

/** Locação feita na loja: nasce confirmada, com a moto escolhida (RP-31). */
export async function createCounterBooking(
  db: Database,
  input: CreateCounterBooking,
  context: { userId: string; now: Date },
): Promise<{ id: string }> {
  const attempt = () => transact(db, (tx) => createInTransaction(tx, input, context));
  try {
    return await attempt();
  } catch (error) {
    if (isBikeConflict(error)) throw bikeTaken();
    if (!isUniqueViolation(error)) throw error;
    // A mesma chave foi gravada ao mesmo tempo, ou o código sorteado já existia.
    return attempt();
  }
}

async function createInTransaction(
  tx: DatabaseClient,
  input: CreateCounterBooking,
  { userId, now }: { userId: string; now: Date },
): Promise<{ id: string }> {
  // Trava a unidade antes de tudo: o reenvio simultâneo espera e encontra a locação já feita.
  await tx.$queryRaw`SELECT id FROM "Bike" WHERE id = ${input.bikeId}::uuid FOR UPDATE`;
  const previous = await findPrevious(tx, input);
  if (previous) return previous;

  const { dates, free } = toFreePeriod(input, now);
  const bike = await tx.bike.findFirst({
    where: { AND: [{ id: input.bikeId }, free] },
    select: { plate: true, modelId: true, model: true },
  });
  if (!bike) throw bikeTaken();
  const { dailyCents, weeklyCents, monthlyCents } = bike.model;
  const rates = { dailyCents, weeklyCents, monthlyCents };
  const { months, weeks, dailies, totalCents } = quoteRental(rates, countDays(input));
  if (totalCents !== input.expectedTotalCents) {
    throw new HttpError(409, "PRICE_CHANGED", "O preço mudou. Confira o novo valor.", { rates });
  }
  const { id } = await tx.booking.create({
    select: { id: true },
    data: {
      code: drawCode(),
      idempotencyKey: input.idempotencyKey,
      status: "CONFIRMED",
      modelId: bike.modelId,
      bikeId: input.bikeId,
      ...dates,
      customerName: input.name,
      customerPhone: input.phone,
      ...rates,
      months,
      weeks,
      dailies,
      totalCents,
      createdAt: now,
    },
  });
  await tx.auditLog.create({
    data: {
      userId,
      action: "create",
      entity: "BOOKING",
      entityId: id,
      changes: { before: null, status: "CONFIRMED", plate: bike.plate },
      createdAt: now,
    },
  });
  return { id };
}

/** Reenvio da mesma locação. Mesma chave com outro dado é recusada. */
async function findPrevious(tx: DatabaseClient, input: CreateCounterBooking) {
  const booking = await tx.booking.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (!booking) return null;
  const isSame =
    booking.bikeId === input.bikeId &&
    fromDatabaseDate(booking.startDate) === input.startDate &&
    fromDatabaseDate(booking.endDate) === input.endDate &&
    booking.totalCents === input.expectedTotalCents &&
    booking.customerName === input.name &&
    booking.customerPhone === input.phone;
  if (isSame) return { id: booking.id };
  throw new HttpError(
    409,
    "IDEMPOTENCY_KEY_REUSED",
    "Esta locação já foi registrada com outros dados. Procure por ela em Pedidos.",
  );
}
