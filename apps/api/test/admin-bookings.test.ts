import { randomUUID } from "node:crypto";
import type { AdminBookingDetail, AdminOverview, ChangeBooking } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { TEST_DATABASE_URL } from "./database.ts";
import { bookingRow, createModel, createUser, NOW, testApp } from "./support.ts";

// Hoje é 10/03/2027 em Serrinha.
const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });
const admin = await createUser(db);
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const get = (url: string, cookie = admin.cookie) => app.inject({ url, headers: { cookie } });
const change = (id: string, payload: ChangeBooking, cookie = admin.cookie) =>
  app.inject({ method: "POST", url: `/admin/bookings/${id}/status`, headers: { cookie }, payload });

type Changes = Partial<Parameters<typeof db.booking.create>[0]["data"]>;
const day = (date: string) => new Date(`${date}T00:00:00Z`);

async function setup(units = 1) {
  const model = await createModel(db, { units: Array(units).fill("AVAILABLE") });
  const bikes = model.bikes.map(({ id }) => id);
  const [bikeId = ""] = bikes;
  const book = (changes: Changes = {}) =>
    db.booking.create({ data: { ...bookingRow(model.id), ...changes } as never });
  return { model, bikes, bikeId, book };
}

test.each([
  ["GET", "/admin/overview"],
  ["GET", "/admin/bookings"],
  ["GET", `/admin/bookings/${randomUUID()}`],
  ["POST", `/admin/bookings/${randomUUID()}/status`],
  ["PUT", `/admin/bookings/${randomUUID()}/contact`],
  ["DELETE", `/admin/bookings/${randomUUID()}/contact`],
] as const)("%s %s exige administrador", async (method, url) => {
  const customer = await createUser(db, "CUSTOMER");
  const payload = method === "POST" ? { action: "decline" } : undefined;
  const call = (cookie: string) =>
    app.inject({ method, url, headers: { cookie }, ...(payload && { payload }) });
  expect((await call("")).statusCode).toBe(401);
  expect((await call("clube_sessao=inventado")).statusCode).toBe(401);
  expect((await call(customer.cookie)).statusCode).toBe(403);
});

test("confirma, entrega e recebe, com histórico de quem fez e sem dado do cliente", async () => {
  const { bikeId, book } = await setup();
  const { id, customerPhone } = await book();

  const before: AdminBookingDetail = (await get(`/admin/bookings/${id}`)).json();
  expect(before.actions).toEqual(["confirm", "decline"]);
  expect(before.freeBikes).toHaveLength(1);

  const confirmed = await change(id, { action: "confirm", bikeId });
  expect(confirmed.json()).toMatchObject({
    status: "CONFIRMED",
    actions: ["swap", "cancel", "pickUp"],
  });
  expect((await change(id, { action: "pickUp" })).json()).toMatchObject({ actions: ["return"] });
  const done: AdminBookingDetail = (await change(id, { action: "return" })).json();
  expect(done.actions).toEqual([]);
  expect(done.history.map(({ status }) => status)).toEqual(["COMPLETED", "ACTIVE", "CONFIRMED"]);
  expect(done.history[0]?.userName).toBe("Equipe de teste");

  const logs = await db.auditLog.findMany({ where: { entityId: id } });
  expect(JSON.stringify(logs)).not.toContain("Fictícia");
  expect(JSON.stringify(logs)).not.toContain(customerPhone);
});

test("duas confirmações simultâneas da mesma unidade: só uma vale", async () => {
  const { bikeId, book } = await setup();
  const rows = [await book(), await book(), await book()];
  const responses = await Promise.all(
    rows.map(({ id }) => change(id, { action: "confirm", bikeId })),
  );
  expect(responses.map((r) => r.statusCode).sort()).toEqual([200, 409, 409]);
  for (const response of responses.filter((r) => r.statusCode === 409)) {
    expect(response.json().code).toBe("BIKE_UNAVAILABLE");
  }
  expect(await db.booking.count({ where: { bikeId, status: "CONFIRMED" } })).toBe(1);
});

test("a mesma ação enviada duas vezes ao mesmo tempo é registrada uma vez só", async () => {
  const { book } = await setup();
  const { id } = await book();
  const responses = await Promise.all([
    change(id, { action: "decline" }),
    change(id, { action: "decline" }),
  ]);
  expect(responses.map((r) => r.statusCode).sort()).toEqual([200, 409]);
  expect(await db.auditLog.count({ where: { entityId: id } })).toBe(1);
});

test.each([
  ["PENDING", "cancel"],
  ["PENDING", "pickUp"],
  ["PENDING", "return"],
  ["CONFIRMED", "decline"],
  ["CONFIRMED", "return"],
  ["ACTIVE", "cancel"],
  ["COMPLETED", "return"],
  ["DECLINED", "decline"],
  ["CANCELLED", "pickUp"],
] as const)("reserva %s não aceita %s", async (status, action) => {
  const { bikeId, book } = await setup();
  const { id } = await book({ status, bikeId });
  expect((await change(id, { action })).statusCode).toBe(409);
  expect(await db.booking.findUnique({ where: { id } })).toMatchObject({ status });
  expect(await db.auditLog.count({ where: { entityId: id } })).toBe(0);
});

test("não confirma com unidade de outro modelo nem em manutenção", async () => {
  const { model, book } = await setup();
  const other = await setup();
  const broken = await db.bike.create({
    data: { modelId: model.id, status: "MAINTENANCE", plate: randomUUID() },
  });
  const { id } = await book();
  for (const bikeId of [other.bikeId, broken.id, randomUUID()]) {
    expect((await change(id, { action: "confirm", bikeId })).statusCode).toBe(409);
  }
});

test("troca a unidade de uma reserva confirmada e libera a anterior", async () => {
  const { bikes, book } = await setup(2);
  const [first = "", second = ""] = bikes;
  const { id } = await book({ status: "CONFIRMED", bikeId: first });
  const detail: AdminBookingDetail = (await get(`/admin/bookings/${id}`)).json();
  expect(detail.freeBikes.filter(({ isCurrent }) => isCurrent)).toHaveLength(1);
  expect(detail.freeBikes).toHaveLength(2);

  expect((await change(id, { action: "swap", bikeId: first })).statusCode).toBe(409);
  expect((await change(id, { action: "swap", bikeId: second })).statusCode).toBe(200);
  const next = await book();
  expect((await change(next.id, { action: "confirm", bikeId: first })).statusCode).toBe(200);
});

test("não entrega antes do dia da retirada nem depois do período, nem confirma período passado", async () => {
  const { bikeId, book } = await setup();
  const future = { startDate: day("2027-03-11"), endDate: day("2027-03-16") };
  const past = { startDate: day("2027-03-05"), endDate: day("2027-03-10") };
  const early = await book({ ...future, status: "CONFIRMED", bikeId });
  const expired = await book({ ...past, status: "CONFIRMED", bikeId });
  const late = await book(past);
  expect((await change(early.id, { action: "pickUp" })).statusCode).toBe(409);
  expect((await change(expired.id, { action: "pickUp" })).statusCode).toBe(409);
  expect((await change(late.id, { action: "confirm", bikeId })).statusCode).toBe(409);
  const detail: AdminBookingDetail = (await get(`/admin/bookings/${late.id}`)).json();
  expect(detail).toMatchObject({ actions: ["decline"], freeBikes: [] });
});

test("moto não devolvida no prazo aparece atrasada, não é oferecida e não é entregue de novo", async () => {
  const { model, bikeId, book } = await setup();
  const late = await book({
    status: "ACTIVE",
    bikeId,
    startDate: day("2027-03-04"),
    endDate: day("2027-03-09"),
  });
  const waiting = await book();
  expect((await get(`/admin/bookings/${late.id}`)).json()).toMatchObject({ isLate: true });
  expect((await get(`/admin/bookings/${waiting.id}`)).json()).toMatchObject({ freeBikes: [] });

  const availability = await app.inject(
    `/bike-models/${model.slug}/availability?startDate=2027-03-10&endDate=2027-03-12`,
  );
  expect(availability.json()).toEqual({ available: false });
  // Sozinha, a atrasada já ocupa a moto: a outra reserva só entra depois desta conferência.
  const next = await book({ status: "CONFIRMED", bikeId });

  const blocked = await change(next.id, { action: "pickUp" });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().message).toContain("ainda não voltou");
  await change(late.id, { action: "return" });
  expect((await change(next.id, { action: "pickUp" })).statusCode).toBe(200);
});

test("devolução prevista para hoje não é atraso e a unidade segue livre para datas futuras", async () => {
  const { bikeId, book } = await setup();
  const due = await book({
    status: "ACTIVE",
    bikeId,
    startDate: day("2027-03-05"),
    endDate: day("2027-03-10"),
  });
  expect((await get(`/admin/bookings/${due.id}`)).json()).toMatchObject({ isLate: false });
  const future = await book({ startDate: day("2027-03-11"), endDate: day("2027-03-16") });
  expect((await get(`/admin/bookings/${future.id}`)).json().freeBikes).toHaveLength(1);
  // Volta hoje e sai hoje (RP-01): dá para confirmar, mas só entregar depois de receber.
  const today = await book();
  await change(today.id, { action: "confirm", bikeId });
  expect((await change(today.id, { action: "pickUp" })).statusCode).toBe(409);
});

test("lista por situação, com total e página", async () => {
  const { book } = await setup();
  const { id } = await book({ createdAt: new Date("2000-01-01") });
  const response = await get("/admin/bookings?status=PENDING&page=1");
  const { items, total } = response.json();
  expect(items[0].id).toBe(id);
  expect(total).toBeGreaterThanOrEqual(items.length);
  expect(items.every(({ status }: { status: string }) => status === "PENDING")).toBe(true);
  expect((await get("/admin/bookings?page=9999")).json().items).toEqual([]);
  expect((await get("/admin/bookings?status=QUALQUER")).statusCode).toBe(400);
});

test("o início conta retiradas e devoluções vencidas junto com as de hoje", async () => {
  // Um "hoje" que nenhum outro teste usa: as contagens são do banco inteiro.
  const past = await testApp({ db, now: () => new Date("2001-03-10T12:00:00Z") });
  const { bikes, book } = await setup(4);
  const period = (start: string, end: string) => ({ startDate: day(start), endDate: day(end) });
  const rows = [
    { status: "ACTIVE", ...period("2001-03-01", "2001-03-05") },
    { status: "ACTIVE", ...period("2001-03-05", "2001-03-10") },
    { status: "CONFIRMED", ...period("2001-03-09", "2001-03-12") },
    { status: "CONFIRMED", ...period("2001-03-11", "2001-03-12") },
  ] as const;
  for (const [index, row] of rows.entries()) await book({ ...row, bikeId: bikes[index] ?? "" });
  const response = await past.inject({ url: "/admin/overview", headers: { cookie: admin.cookie } });
  await past.close();
  expect(response.json().counts).toMatchObject({ pickUpsToday: 1, returnsToday: 2 });
  expect(response.json().today.map(({ isLate }: { isLate: boolean }) => isLate)).toEqual([
    true,
    false,
    false,
  ]);
});

test("duas confirmações do mesmo pedido com motos diferentes: a segunda é recusada", async () => {
  const { bikes, book } = await setup(2);
  const { id } = await book();
  const responses = await Promise.all(
    bikes.map((bikeId) => change(id, { action: "confirm", bikeId })),
  );
  expect(responses.map((r) => r.statusCode).sort()).toEqual([200, 409]);
  const confirmed = responses.find((r) => r.statusCode === 200)?.json();
  expect((await get(`/admin/bookings/${id}`)).json().plate).toBe(confirmed.plate);
  expect(await db.auditLog.count({ where: { entityId: id } })).toBe(1);
});

test("a entrega espera a troca de moto em curso e sai com a moto nova", async () => {
  const { bikes, book } = await setup(2);
  const [first = "", second = ""] = bikes;
  const { id } = await book({ status: "CONFIRMED", bikeId: first });
  let pickUp: ReturnType<typeof change> | undefined;
  await db.$transaction(async (tx) => {
    await tx.booking.update({ where: { id }, data: { bikeId: second } });
    pickUp = change(id, { action: "pickUp" });
    pickUp.then(() => {});
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
  expect((await pickUp)?.statusCode).toBe(200);
  expect(await db.booking.findUnique({ where: { id } })).toMatchObject({ bikeId: second });
});

const contact = (id: string, payload?: object) =>
  app.inject({
    method: payload ? "PUT" : "DELETE",
    url: `/admin/bookings/${id}/contact`,
    headers: { cookie: admin.cookie },
    ...(payload && { payload }),
  });

test("apaga o contato a pedido só de pedido encerrado que não virou locação", async () => {
  const { bikeId, book } = await setup();
  const past = { startDate: day("2027-03-05"), endDate: day("2027-03-10") };
  const allowed = [
    await book({ status: "DECLINED" }),
    await book({ status: "CANCELLED" }),
    await book(past),
  ];
  for (const { id, customerPhone } of allowed) {
    expect((await get(`/admin/bookings/${id}`)).json().canEraseContact).toBe(true);
    const erased = await contact(id);
    expect(erased.json()).toMatchObject({
      customerName: null,
      customerPhone: null,
      canEraseContact: false,
      history: [{ action: "contactErase" }],
    });
    const logs = await db.auditLog.findMany({ where: { entityId: id } });
    expect(JSON.stringify(logs)).not.toContain(customerPhone);
    expect((await contact(id)).statusCode).toBe(409);
  }
  const kept = [
    await book(),
    await book({ status: "CONFIRMED", bikeId }),
    await book({ ...past, status: "COMPLETED", bikeId }),
  ];
  for (const { id, customerPhone } of kept) {
    expect((await get(`/admin/bookings/${id}`)).json().canEraseContact).toBe(false);
    expect((await contact(id)).statusCode).toBe(409);
    expect(await db.booking.findUnique({ where: { id } })).toMatchObject({ customerPhone });
  }
});

test("corrige o contato e registra sem guardar o dado no histórico", async () => {
  const { book } = await setup();
  const { id } = await book();
  const fixed = await contact(id, { name: "Nome Certo", phone: "(75) 90000-4321" });
  expect(fixed.json()).toMatchObject({
    customerName: "Nome Certo",
    customerPhone: "+5575900004321",
  });
  expect((await contact(id, { name: "", phone: "1" })).statusCode).toBe(400);
  const [log] = await db.auditLog.findMany({ where: { entityId: id } });
  expect(log).toMatchObject({ action: "contactUpdate", userId: admin.id });
  expect(JSON.stringify(log)).not.toMatch(/Certo|4321/);
});

test("pedido vencido sem resposta não conta como novo nem ocupa a fila", async () => {
  const { book } = await setup();
  const period = { startDate: day("2027-03-05"), endDate: day("2027-03-10") };
  const expired = await book({ ...period, createdAt: new Date("1999-01-01") });
  // É o mais antigo de todos: se contasse, seria o primeiro do resumo.
  const overview: AdminOverview = (await get("/admin/overview")).json();
  expect(overview.pending.map(({ id }) => id)).not.toContain(expired.id);
  expect((await get(`/admin/bookings/${expired.id}`)).json()).toMatchObject({ isExpired: true });
  const { items } = (await get("/admin/bookings?status=PENDING")).json();
  expect(items.map(({ id }: { id: string }) => id)).not.toContain(expired.id);
});

test("a devolução registrada guarda o momento real", async () => {
  const { bikeId, book } = await setup();
  const { id } = await book({ status: "ACTIVE", bikeId });
  await change(id, { action: "return" });
  expect((await db.booking.findUnique({ where: { id } }))?.returnedAt).toEqual(NOW);
});
