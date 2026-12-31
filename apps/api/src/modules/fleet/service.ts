import type { AdminBike, AdminBikeModel, BikeStatus, SaveBikeModel } from "@clube/contracts";
import { PAGE_SIZE } from "@clube/contracts";
import { type Database, type DatabaseClient, isUniqueViolation, type Prisma } from "@clube/db";
import { HttpError } from "../../errors.ts";
import { modelNotFound } from "../catalog/service.ts";
import { toWebp } from "../photos/process.ts";

/** O total diz se dá para excluir; as abertas, se dá para inativar. O histórico não é carregado. */
const bookingCounts = {
  bookings: { where: { status: { in: ["CONFIRMED", "ACTIVE"] } }, select: { id: true } },
  _count: { select: { bookings: true } },
} satisfies Prisma.BikeSelect;

const modelFields = {
  id: true,
  slug: true,
  name: true,
  category: true,
  tagline: true,
  imageUrl: true,
  dailyCents: true,
  weeklyCents: true,
  monthlyCents: true,
  isActive: true,
  bikes: {
    select: {
      id: true,
      plate: true,
      status: true,
      ...bookingCounts,
    },
    orderBy: { plate: "asc" },
  },
  _count: { select: { bookings: true } },
} satisfies Prisma.BikeModelSelect;

type Row = Prisma.BikeModelGetPayload<{ select: typeof modelFields }>;

const toAdminModel = ({ _count, bikes, ...model }: Row): AdminBikeModel => ({
  ...model,
  hasBookings: _count.bookings > 0,
  bikes: bikes.map(
    ({ bookings, _count, ...bike }): AdminBike => ({
      ...bike,
      openBookings: bookings.length,
      canDelete: _count.bookings === 0,
    }),
  ),
});

interface Author {
  userId: string;
  now: Date;
}

const audit = (
  tx: DatabaseClient,
  { userId, now }: Author,
  entry: Pick<Prisma.AuditLogUncheckedCreateInput, "action" | "entity" | "entityId" | "changes">,
) => tx.auditLog.create({ data: { userId, createdAt: now, ...entry } });

export async function listModels(db: Database, page: number) {
  const [rows, total] = await db.$transaction([
    db.bikeModel.findMany({
      select: modelFields,
      orderBy: [{ isActive: "desc" }, { name: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.bikeModel.count(),
  ]);
  return { items: rows.map(toAdminModel), total };
}

export async function getModel(db: DatabaseClient, id: string): Promise<AdminBikeModel> {
  const row = await db.bikeModel.findUnique({ where: { id }, select: modelFields });
  if (!row) throw modelNotFound();
  return toAdminModel(row);
}

/** "Honda CG 160" vira "honda-cg-160". */
const toSlug = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** O endereço nasce do nome e não muda depois: link compartilhado continua valendo. */
async function freeSlug(tx: DatabaseClient, name: string): Promise<string> {
  const base = toSlug(name);
  const taken = await tx.bikeModel.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const slugs = new Set(taken.map(({ slug }) => slug));
  let slug = base;
  for (let suffix = 2; slugs.has(slug); suffix++) slug = `${base}-${suffix}`;
  return slug;
}

export async function createModel(db: Database, input: SaveBikeModel, author: Author) {
  return db.$transaction(async (tx) => {
    // Dois cadastros simultâneos com o mesmo nome escolheriam o mesmo endereço.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4, 0)`;
    const { id } = await tx.bikeModel.create({
      data: { ...input, slug: await freeSlug(tx, input.name), isActive: false },
      select: { id: true },
    });
    await audit(tx, author, {
      action: "create",
      entity: "BIKE_MODEL",
      entityId: id,
      changes: { after: input },
    });
    return getModel(tx, id);
  });
}

/** Trava o modelo, para o "antes" da auditoria ser mesmo o que foi trocado. */
async function lockModel(tx: DatabaseClient, id: string): Promise<AdminBikeModel> {
  await tx.$queryRaw`SELECT id FROM "BikeModel" WHERE id = ${id}::uuid FOR UPDATE`;
  return getModel(tx, id);
}

export async function updateModel(
  db: Database,
  id: string,
  input: SaveBikeModel | { isActive: boolean },
  author: Author,
) {
  return db.$transaction(async (tx) => {
    const current = await lockModel(tx, id);
    const before = Object.fromEntries(
      Object.keys(input).map((key) => [key, current[key as keyof typeof input]]),
    );
    await tx.bikeModel.update({ where: { id }, data: input });
    await audit(tx, author, {
      action: "update",
      entity: "BIKE_MODEL",
      entityId: id,
      changes: { before, after: input },
    });
    return getModel(tx, id);
  });
}

export async function deleteModel(db: Database, id: string, author: Author): Promise<void> {
  await db.$transaction(async (tx) => {
    const { name, bikes, hasBookings } = await lockModel(tx, id);
    if (hasBookings) {
      throw new HttpError(
        409,
        "CONFLICT",
        "Este modelo já teve pedidos e não pode ser excluído. Tire-o do site.",
      );
    }
    await tx.bike.deleteMany({ where: { modelId: id } });
    await tx.bikeModel.delete({ where: { id } });
    await audit(tx, author, {
      action: "delete",
      entity: "BIKE_MODEL",
      entityId: id,
      changes: { before: { name, plates: bikes.map(({ plate }) => plate) } },
    });
  });
}

export async function savePhoto(db: Database, id: string, file: Buffer, author: Author) {
  const data = await toWebp(file);
  return db.$transaction(async (tx) => {
    await lockModel(tx, id);
    await tx.photo.deleteMany({ where: { modelId: id } });
    const photo = await tx.photo.create({ data: { modelId: id, data }, select: { id: true } });
    await tx.bikeModel.update({ where: { id }, data: { imageUrl: `/fotos/${photo.id}` } });
    await audit(tx, author, {
      action: "photo",
      entity: "BIKE_MODEL",
      entityId: id,
      changes: { after: { photoId: photo.id } },
    });
    return getModel(tx, id);
  });
}

const plateTaken = () =>
  new HttpError(409, "CONFLICT", "Já existe uma moto com esta placa.", {
    fields: { plate: "Já existe uma moto com esta placa." },
  });

export async function addBike(
  db: Database,
  modelId: string,
  input: { plate: string },
  author: Author,
) {
  try {
    return await db.$transaction(async (tx) => {
      await lockModel(tx, modelId);
      const { id } = await tx.bike.create({ data: { ...input, modelId }, select: { id: true } });
      await audit(tx, author, {
        action: "create",
        entity: "BIKE",
        entityId: id,
        changes: { after: input },
      });
      return getModel(tx, modelId);
    });
  } catch (error) {
    throw isUniqueViolation(error) ? plateTaken() : error;
  }
}

/** A mesma trava da confirmação: não se mexe na moto que está sendo reservada agora. */
async function lockBike(tx: DatabaseClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Bike" WHERE id = ${id}::uuid FOR UPDATE`;
  const bike = await tx.bike.findUnique({
    where: { id },
    select: { modelId: true, plate: true, status: true, ...bookingCounts },
  });
  if (!bike) throw modelNotFound();
  return bike;
}

export async function setBikeStatus(
  db: Database,
  id: string,
  status: BikeStatus,
  author: Author,
): Promise<AdminBikeModel> {
  return db.$transaction(async (tx) => {
    const bike = await lockBike(tx, id);
    if (status === "INACTIVE" && bike.bookings.length > 0) {
      throw new HttpError(
        409,
        "CONFLICT",
        "Esta moto tem reserva confirmada ou em andamento. Troque a moto da reserva antes de inativar.",
      );
    }
    await tx.bike.update({ where: { id }, data: { status } });
    await audit(tx, author, {
      action: "update",
      entity: "BIKE",
      entityId: id,
      changes: { before: { status: bike.status }, after: { status } },
    });
    return getModel(tx, bike.modelId);
  });
}

export async function deleteBike(db: Database, id: string, author: Author) {
  return db.$transaction(async (tx) => {
    const bike = await lockBike(tx, id);
    if (bike._count.bookings > 0) {
      throw new HttpError(
        409,
        "CONFLICT",
        "Esta moto já teve reservas e não pode ser excluída. Marque como inativa.",
      );
    }
    await tx.bike.delete({ where: { id } });
    await audit(tx, author, {
      action: "delete",
      entity: "BIKE",
      entityId: id,
      changes: { before: { plate: bike.plate } },
    });
    return getModel(tx, bike.modelId);
  });
}
