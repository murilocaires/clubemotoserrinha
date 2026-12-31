import {
  type BikeModel,
  type ListBikeModels,
  periodErrors,
  type RentalPeriod,
  todayInBahia,
} from "@clube/contracts";
import type { Database, DatabaseClient } from "@clube/db";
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

export async function listBikeModels(
  db: Database,
  { page, pageSize }: { page: number; pageSize: number },
): Promise<ListBikeModels> {
  const [items, total] = await db.$transaction([
    db.bikeModel.findMany({
      where: visible,
      select: catalogFields,
      orderBy: [{ dailyCents: "asc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.bikeModel.count({ where: visible }),
  ]);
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
  if (!model) throw new HttpError(404, "NOT_FOUND", "Moto não encontrada.");
  return model;
}

export function assertValidPeriod(period: RentalPeriod, now: Date): void {
  const fields = periodErrors(period, todayInBahia(now));
  if (fields) throw new HttpError(400, "INVALID_INPUT", "Confira as datas.", { fields });
}

/** Há ao menos uma mesma unidade livre no período inteiro (RP-11). */
export async function isAvailable(
  db: DatabaseClient,
  modelId: string,
  { startDate, endDate }: RentalPeriod,
): Promise<boolean> {
  const bike = await db.bike.findFirst({
    select: { id: true },
    where: {
      modelId,
      status: "AVAILABLE",
      bookings: {
        none: {
          status: { in: ["CONFIRMED", "ACTIVE"] },
          startDate: { lt: toDatabaseDate(endDate) },
          endDate: { gt: toDatabaseDate(startDate) },
        },
      },
    },
  });
  return bike !== null;
}
