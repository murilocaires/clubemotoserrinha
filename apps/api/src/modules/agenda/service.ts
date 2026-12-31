import { AGENDA_DAYS, addDays, type agendaSchema, todayInBahia } from "@clube/contracts";
import type { Database } from "@clube/db";
import type { z } from "zod";
import { fromDatabaseDate, toDatabaseDate } from "../../dates.ts";
import { isLate } from "../admin-bookings/service.ts";

export const AGENDA_PAGE_SIZE = 50;

export async function getAgenda(
  db: Database,
  { startDate, page }: { startDate: string; page: number },
  now: Date,
): Promise<z.infer<typeof agendaSchema>> {
  const today = todayInBahia(now);
  const first = toDatabaseDate(startDate);
  const end = toDatabaseDate(addDays(startDate, AGENDA_DAYS));
  const where = { status: { not: "INACTIVE" } } as const;
  const [bikes, total] = await db.$transaction([
    db.bike.findMany({
      where,
      orderBy: [{ model: { name: "asc" } }, { plate: "asc" }],
      skip: (page - 1) * AGENDA_PAGE_SIZE,
      take: AGENDA_PAGE_SIZE,
      select: {
        id: true,
        plate: true,
        status: true,
        model: { select: { name: true } },
        bookings: {
          // A atrasada entra mesmo com o período já encerrado: a moto continua na rua (RP-19).
          where: {
            startDate: { lt: end },
            OR: [
              { status: "CONFIRMED", endDate: { gt: first } },
              { status: "ACTIVE", endDate: { gt: first } },
              { status: "ACTIVE", endDate: { lt: toDatabaseDate(today) } },
            ],
          },
          select: {
            id: true,
            code: true,
            status: true,
            customerName: true,
            startDate: true,
            endDate: true,
          },
          orderBy: { startDate: "asc" },
        },
      },
    }),
    db.bike.count({ where }),
  ]);
  return {
    items: bikes.map(({ model, bookings, ...bike }) => ({
      ...bike,
      modelName: model.name,
      bookings: bookings.map((booking) => {
        const endDate = fromDatabaseDate(booking.endDate);
        return {
          ...booking,
          // O filtro da consulta só traz estes dois.
          status: booking.status === "ACTIVE" ? ("ACTIVE" as const) : ("CONFIRMED" as const),
          startDate: fromDatabaseDate(booking.startDate),
          endDate,
          isLate: isLate(booking.status, endDate, today),
        };
      }),
    })),
    total,
  };
}
