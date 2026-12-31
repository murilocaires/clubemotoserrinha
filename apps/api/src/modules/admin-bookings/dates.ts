import {
  type AdminBookingDetail,
  canChangeDates,
  countDays,
  dateChangeErrors,
  formatCalendarDate,
  quoteRental,
  type RentalPeriod,
  todayInBahia,
} from "@clube/contracts";
import { type Database, type DatabaseClient, isBikeConflict, type Prisma } from "@clube/db";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";
import { transact } from "../../transaction.ts";
import { freeBikeWhere } from "../catalog/service.ts";
import { bikeTaken, bookingNotFound, getBooking } from "./service.ts";

/**
 * Prorroga, encurta ou muda as datas (RP-30). O total é refeito para o período inteiro com os
 * preços guardados no pedido (RP-12), então prorrogar uma semana pode virar pacote de mês.
 */
export async function changeDates(
  db: Database,
  id: string,
  period: RentalPeriod,
  { userId, now }: { userId: string; now: Date },
): Promise<AdminBookingDetail> {
  const today = todayInBahia(now);
  try {
    return await transact(db, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id}::uuid FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id },
        include: { bike: { select: { plate: true } } },
      });
      if (!booking) throw bookingNotFound();
      const { status, bikeId, modelId, dailyCents, weeklyCents, monthlyCents } = booking;
      if (!canChangeDates(status)) {
        throw new HttpError(409, "CONFLICT", "Este pedido já foi encerrado. Confira de novo.");
      }
      const before = {
        startDate: fromDatabaseDate(booking.startDate),
        endDate: fromDatabaseDate(booking.endDate),
        totalCents: booking.totalCents,
      };
      const isActive = status === "ACTIVE";
      const fields = dateChangeErrors(period, { ...before, isActive }, today);
      if (fields) throw new HttpError(400, "INVALID_INPUT", "Confira as datas.", { fields });

      const dates = {
        startDate: toDatabaseDate(period.startDate),
        endDate: toDatabaseDate(period.endDate),
      };
      const bike = bikeId
        ? await findBike(tx, { id, bikeId, modelId, isActive, dates, today })
        : null;
      const rates = { dailyCents, weeklyCents, monthlyCents };
      const { months, weeks, dailies, totalCents } = quoteRental(rates, countDays(period));
      await tx.booking.update({
        where: { id },
        data: { ...dates, months, weeks, dailies, totalCents, ...(bike && { bikeId: bike.id }) },
      });
      const { startDate, endDate } = period;
      const plate = bike && bike.plate !== booking.bike?.plate ? bike.plate : null;
      await tx.auditLog.create({
        data: {
          userId,
          action: "dates",
          entity: "BOOKING",
          entityId: id,
          changes: {
            before: status,
            status,
            plate,
            dates: { before, after: { startDate, endDate, totalCents } },
          },
          createdAt: now,
        },
      });
      return getBooking(tx, id, now);
    });
  } catch (error) {
    // Outra reserva entrou na mesma moto neste instante.
    throw isBikeConflict(error) ? bikeTaken() : error;
  }
}

/** A mesma moto, se estiver livre nas datas novas. Senão, e se ela ainda não saiu, outra igual. */
async function findBike(
  tx: DatabaseClient,
  target: {
    id: string;
    bikeId: string;
    modelId: string;
    isActive: boolean;
    dates: { startDate: Date; endDate: Date };
    today: string;
  },
) {
  const { id, bikeId, modelId, isActive, dates, today } = target;
  const free = freeBikeWhere(dates, today, id);
  /** Trava antes de conferir: quem inativa ou reserva a mesma moto agora espera. */
  const lockIfFree = async (chosen: string, where: Prisma.BikeWhereInput) => {
    await tx.$queryRaw`SELECT id FROM "Bike" WHERE id = ${chosen}::uuid FOR UPDATE`;
    const select = { id: true, plate: true } as const;
    return tx.bike.findFirst({ where: { AND: [{ id: chosen }, where] }, select });
  };
  // Em manutenção a reserva continua com ela, como na confirmação (RP-20).
  const same = await lockIfFree(bikeId, { bookings: free.bookings });
  if (same) return same;
  const others = isActive
    ? []
    : await tx.bike.findMany({
        where: { modelId, ...free },
        select: { id: true },
        orderBy: { plate: "asc" },
      });
  for (const other of others) {
    const found = await lockIfFree(other.id, free);
    if (found) return found;
  }
  const next = await tx.booking.findFirst({
    where: {
      bikeId,
      id: { not: id },
      status: { in: ["CONFIRMED", "ACTIVE"] },
      startDate: { lt: dates.endDate },
      endDate: { gt: dates.startDate },
    },
    select: { code: true, startDate: true },
    orderBy: { startDate: "asc" },
  });
  if (!isActive || !next) {
    throw new HttpError(409, "BIKE_UNAVAILABLE", "Nenhuma moto deste modelo está livre nas datas.");
  }
  const start = formatCalendarDate(fromDatabaseDate(next.startDate));
  throw new HttpError(
    409,
    "BIKE_UNAVAILABLE",
    `Esta moto está reservada a partir de ${start} (pedido ${next.code}). Troque a moto daquele pedido ou escolha uma data até lá.`,
  );
}
