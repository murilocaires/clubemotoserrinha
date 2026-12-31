import { randomInt, randomUUID } from "node:crypto";
import type { AdminBikeModel, SaveBikeModel } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import sharp from "sharp";
import { afterAll, expect, test } from "vitest";
import { toWebp } from "../src/modules/photos/process.ts";
import { TEST_DATABASE_URL } from "./database.ts";
import { bookingRow, createModel, createUser, testApp } from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });
const { id: userId, cookie } = await createUser(db);
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

type Method = "GET" | "POST" | "PUT" | "DELETE";
const call = (method: Method, url: string, payload?: object | Buffer, type?: string) =>
  app.inject({
    method,
    url,
    headers: { cookie, ...(type && { "content-type": type }) },
    ...(payload && { payload }),
  });

const letters = () =>
  Array.from({ length: 3 }, () => String.fromCharCode(65 + randomInt(26))).join("");
const newPlate = () => `${letters()}${randomInt(10)}A${randomInt(10, 100)}`;
const input = (changes: Partial<SaveBikeModel> = {}) => ({
  name: `Moto ${randomUUID()}`,
  category: "Versátil",
  tagline: "",
  dailyCents: 8000,
  weeklyCents: 47000,
  monthlyCents: null,
  ...changes,
});
const create = async (changes?: Partial<SaveBikeModel>): Promise<AdminBikeModel> =>
  (await call("POST", "/admin/bike-models", input(changes))).json();
const publicModel = (slug: string) => app.inject(`/bike-models/${slug}`);

const id = randomUUID();
test.each([
  ["GET", "/admin/bike-models"],
  ["POST", "/admin/bike-models"],
  ["GET", `/admin/bike-models/${id}`],
  ["PUT", `/admin/bike-models/${id}`],
  ["PUT", `/admin/bike-models/${id}/visibility`],
  ["DELETE", `/admin/bike-models/${id}`],
  ["POST", `/admin/bike-models/${id}/photo`],
  ["POST", `/admin/bike-models/${id}/bikes`],
  ["PUT", `/admin/bikes/${id}/status`],
  ["DELETE", `/admin/bikes/${id}`],
] as const)("%s %s exige administrador", async (method, url) => {
  const customer = await createUser(db, "CUSTOMER");
  const send = (header: string) => app.inject({ method, url, headers: { cookie: header } });
  expect((await send("")).statusCode).toBe(401);
  expect((await send(customer.cookie)).statusCode).toBe(403);
});

test("cadastra fora do site, publica com uma moto e o site mostra", async () => {
  const model = await create({ name: `Ação Ágil ${randomInt(1e9)}` });
  expect(model).toMatchObject({ isActive: false, tagline: null, bikes: [], hasBookings: false });
  expect(model.slug).toMatch(/^acao-agil-\d+$/);

  const url = `/admin/bike-models/${model.id}`;
  await call("PUT", `${url}/visibility`, { isActive: true });
  expect((await publicModel(model.slug)).statusCode).toBe(404);
  const plate = newPlate();
  const typed = `${plate.slice(0, 3).toLowerCase()}-${plate.slice(3)}`;
  const added = await call("POST", `${url}/bikes`, { plate: typed });
  expect(added.json().bikes).toEqual([
    { id: expect.any(String), plate, status: "AVAILABLE", openBookings: 0, canDelete: true },
  ]);
  expect((await publicModel(model.slug)).json()).toMatchObject({ dailyCents: 8000 });
});

test("nomes iguais ganham endereços diferentes, mesmo ao mesmo tempo, e renomear não muda o endereço", async () => {
  const name = `Repetida ${randomInt(1e9)}`;
  const models = await Promise.all([create({ name }), create({ name }), create({ name })]);
  expect(new Set(models.map(({ slug }) => slug)).size).toBe(3);
  const [first] = models;
  const renamed = await call("PUT", `/admin/bike-models/${first?.id}`, input({ name: "Outra" }));
  expect(renamed.json()).toMatchObject({ name: "Outra", slug: first?.slug });
});

test.each([
  ["sem nome", { name: " " }, "name"],
  ["nome só com símbolos", { name: "---" }, "name"],
  ["preço zero", { dailyCents: 0 }, "dailyCents"],
  ["preço quebrado", { dailyCents: 80.5 }, "dailyCents"],
  ["preço absurdo", { monthlyCents: 5_000_001 }, "monthlyCents"],
])("recusa %s e aponta o campo", async (_, changes, field) => {
  const response = await call("POST", "/admin/bike-models", input(changes));
  expect(response.statusCode).toBe(400);
  expect(Object.keys(response.json().fields)).toEqual([field]);
});

test("mudar o preço guarda antes e depois na auditoria e não altera pedido feito", async () => {
  const model = await create();
  const booking = await db.booking.create({ data: bookingRow(model.id) });
  await call("PUT", `/admin/bike-models/${model.id}`, input({ dailyCents: 9000 }));
  const log = await db.auditLog.findFirst({ where: { entityId: model.id, action: "update" } });
  expect(log).toMatchObject({
    userId,
    changes: { before: { dailyCents: 8000 }, after: { dailyCents: 9000 } },
  });
  expect(await db.booking.findUnique({ where: { id: booking.id } })).toMatchObject({
    totalCents: 30000,
  });
});

test("exclui modelo sem pedido e recusa o que já teve", async () => {
  const model = await create();
  await call("POST", `/admin/bike-models/${model.id}/bikes`, { plate: newPlate() });
  expect((await call("DELETE", `/admin/bike-models/${model.id}`)).statusCode).toBe(204);
  expect((await call("GET", `/admin/bike-models/${model.id}`)).statusCode).toBe(404);

  const used = await create();
  await db.booking.create({ data: { ...bookingRow(used.id), status: "DECLINED" } });
  expect((await call("DELETE", `/admin/bike-models/${used.id}`)).statusCode).toBe(409);
});

test("placa repetida ou inválida é recusada no campo", async () => {
  const model = await create();
  const url = `/admin/bike-models/${model.id}/bikes`;
  const plate = newPlate();
  await call("POST", url, { plate });
  const repeated = await call("POST", url, { plate });
  expect(repeated.statusCode).toBe(409);
  expect(repeated.json().fields).toHaveProperty("plate");
  expect((await call("POST", url, { plate: "ABC12" })).statusCode).toBe(400);
});

test("moto com reserva aberta não é inativada; em manutenção, não é entregue", async () => {
  const model = await createModel(db);
  const bikeId = model.bikes[0]?.id ?? "";
  const url = `/admin/bikes/${bikeId}/status`;
  const booking = await db.booking.create({
    data: { ...bookingRow(model.id), bikeId, status: "CONFIRMED" },
  });
  expect((await call("PUT", url, { status: "INACTIVE" })).statusCode).toBe(409);

  expect((await call("PUT", url, { status: "MAINTENANCE" })).statusCode).toBe(200);
  const pickUp = () => call("POST", `/admin/bookings/${booking.id}/status`, { action: "pickUp" });
  expect((await pickUp()).json().message).toContain("manutenção");
  await call("PUT", url, { status: "AVAILABLE" });
  expect((await pickUp()).statusCode).toBe(200);
  await call("POST", `/admin/bookings/${booking.id}/status`, { action: "return" });
  expect((await call("PUT", url, { status: "INACTIVE" })).statusCode).toBe(200);
});

test("placa digitada errado é excluída; moto com reserva no passado, não", async () => {
  const model = await createModel(db, { units: ["AVAILABLE", "AVAILABLE"] });
  const [used, unused] = model.bikes.map((bike) => bike.id);
  await db.booking.create({
    data: { ...bookingRow(model.id), bikeId: used ?? "", status: "COMPLETED" },
  });
  const remaining = await call("DELETE", `/admin/bikes/${unused}`);
  expect(remaining.json().bikes).toMatchObject([{ id: used, canDelete: false }]);
  expect((await call("DELETE", `/admin/bikes/${used}`)).statusCode).toBe(409);
});

const jpeg = () =>
  sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#85ad45" } })
    .withExif({ IFD0: { Copyright: "dado que precisa sumir" } })
    .jpeg()
    .toBuffer();

test("a foto vira WebP menor, sem metadados, e a troca apaga a anterior", async () => {
  const model = await create();
  const url = `/admin/bike-models/${model.id}/photo`;
  const first: AdminBikeModel = (await call("POST", url, await jpeg(), "image/jpeg")).json();
  expect(first.imageUrl).toMatch(/^\/fotos\/[0-9a-f-]{36}$/);

  const photoUrl = (path: string | null) => `/photos/${path?.split("/").at(-1)}`;
  const photo = await app.inject(photoUrl(first.imageUrl));
  expect(photo.headers).toMatchObject({
    "content-type": "image/webp",
    "cache-control": "public, max-age=31536000, immutable",
  });
  const metadata = await sharp(photo.rawPayload).metadata();
  expect(metadata).toMatchObject({ format: "webp", width: 1200, height: 600 });
  expect(metadata.exif).toBeUndefined();

  await call("POST", url, await jpeg(), "image/png");
  expect((await app.inject(photoUrl(first.imageUrl))).statusCode).toBe(404);
  expect(await db.photo.count({ where: { modelId: model.id } })).toBe(1);
});

test.each([
  ["texto com nome de imagem", Buffer.from("<script>alert(1)</script>"), "image/png", 400],
  ["SVG disfarçado", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), "image/png", 400],
  ["SVG declarado", Buffer.from("<svg/>"), "image/svg+xml", 415],
  ["arquivo acima de 10 MB", Buffer.alloc(10 * 1024 * 1024 + 1), "image/jpeg", 413],
])("recusa %s", async (_, file, type, status) => {
  const model = await create();
  const response = await call("POST", `/admin/bike-models/${model.id}/photo`, file, type);
  expect(response.statusCode).toBe(status);
  expect(await db.photo.count({ where: { modelId: model.id } })).toBe(0);
});

test("JPEG progressivo enorme é recusado antes de ocupar a memória", async () => {
  const blank = { width: 6000, height: 5000, channels: 3, background: "#fff" } as const;
  const file = await sharp({ create: blank }).jpeg({ progressive: true }).toBuffer();
  await expect(toWebp(file)).rejects.toThrow(/menor/);
  const small = await sharp({ create: { ...blank, width: 600 } }).jpeg({ progressive: true });
  expect((await toWebp(await small.toBuffer())).byteLength).toBeGreaterThan(0);
});
