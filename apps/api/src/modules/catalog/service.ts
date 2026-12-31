import type { ListBikeModels } from "@clube/contracts";
import type { Database } from "@clube/db";

/** Só entra no catálogo o modelo ativo com ao menos uma moto em operação. */
export async function listBikeModels(
  db: Database,
  { page, pageSize }: { page: number; pageSize: number },
): Promise<ListBikeModels> {
  const where = { isActive: true, bikes: { some: { status: { not: "INACTIVE" as const } } } };
  const [items, total] = await db.$transaction([
    db.bikeModel.findMany({
      where,
      select: { slug: true, name: true, dailyCents: true, weeklyCents: true, monthlyCents: true },
      orderBy: [{ dailyCents: "asc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.bikeModel.count({ where }),
  ]);
  return { items, total };
}
