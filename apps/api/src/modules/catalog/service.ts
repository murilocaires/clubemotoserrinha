import {
  type BikeModel,
  type ListBikeModels,
  type ListBikeModelsQuery,
  periodErrors,
  type RentalPeriod,
  todayInBahia,
} from "@clube/contracts";
import type { Database, DatabaseClient, Prisma } from "@clube/db";
import { toDatabaseDate } from "../../dates.ts";
import { HttpError } from "../../errors.ts";

/** Só entra no catálogo o modelo ativo com ao menos uma moto em operação. */
const visible = { isActive: true, bikes: { some: { status: { not: "INACTIVE" } } } } as const;

const catalogFields = {
  slug: true,
  name: true,
  category: true,
  tagline: true,
  imageUrl: true,
  dailyCents: true,
  weeklyCents: true,
  monthlyCents: true,
} as const;

export const modelNotFound = () => new HttpError(404, "NOT_FOUND", "Moto não encontrada.");

export async function listBikeModels(
  db: Database,
  { page, pageSize, startDate, endDate }: ListBikeModelsQuery,
  now: Date,
): Promise<ListBikeModels> {
  const period = startDate && endDate ? { startDate, endDate } : null;
  if (period) assertValidPeriod(period, now);
  const [models, total] = await db.$transaction([
    db.bikeModel.findMany({
      where: visible,
      select: { id: true, ...catalogFields },
      orderBy: [{ dailyCents: "asc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.bikeModel.count({ where: visible }),
  ]);
  // Uma consulta para a página inteira, e não uma por modelo.
  const freeBikes = period
    ? await db.bike.findMany({
        where: {
          modelId: { in: models.map(({ id }) => id) },
          ...freeBikeWhere(toDates(period), todayInBahia(now)),
        },
        select: { modelId: true },
        distinct: ["modelId"],
      })
    : [];
  const free = new Set(freeBikes.map(({ modelId }) => modelId));
  const items = models.map(({ id, ...model }) => ({
    ...model,
    available: period && free.has(id),
  }));
  return { items, total };
}

export async function getBikeModel(
  db: DatabaseClient,
  slug: string,
): Promise<BikeModel & { id: string }> {
  const model = await db.bikeModel.findFirst({
    where: { ...visible, slug },
    select: { id: true, ...catalogFields },
  });
  if (!model) throw modelNotFound();
  return model;
}

const toDates = ({ startDate, endDate }: RentalPeriod) => ({
  startDate: toDatabaseDate(startDate),
  endDate: toDatabaseDate(endDate),
});

export function assertValidPeriod(period: RentalPeriod, now: Date): void {
  const fields = periodErrors(period, todayInBahia(now));
  if (fields) throw new HttpError(400, "INVALID_INPUT", "Confira as datas.", { fields });
}

/**
 * Unidade livre no período inteiro. A que está na rua com a devolução vencida segue ocupada
 * para quem quer retirar até hoje (RP-19). `except` ignora a própria reserva, ao trocar a moto.
 */
export function freeBikeWhere(
  { startDate, endDate }: { startDate: Date; endDate: Date },
  today: string,
  except?: string,
) {
  const isPast = startDate <= toDatabaseDate(today);
  return {
    status: "AVAILABLE",
    bookings: {
      none: {
        ...(except && { id: { not: except } }),
        OR: [
          {
            status: { in: ["CONFIRMED", "ACTIVE"] },
            startDate: { lt: endDate },
            endDate: { gt: startDate },
          },
          ...(isPast
            ? [{ status: "ACTIVE" as const, endDate: { lt: toDatabaseDate(today) } }]
            : []),
        ],
      },
    },
  } satisfies Prisma.BikeWhereInput;
}

/** Há ao menos uma mesma unidade livre no período inteiro (RP-11). */
export async function isAvailable(
  db: DatabaseClient,
  modelId: string,
  period: RentalPeriod,
  now: Date,
): Promise<boolean> {
  const bike = await db.bike.findFirst({
    select: { id: true },
    where: { modelId, ...freeBikeWhere(toDates(period), todayInBahia(now)) },
  });
  return bike !== null;
}
