import { randomUUID } from "node:crypto";
import type { AdminBookingDetail } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { TEST_DATABASE_URL } from "./database.ts";
import {
  bookingInput,
  bookingRow,
  createModel,
  createUser,
  NOW,
  randomPhone,
  testApp,
} from "./support.ts";

// Hoje é 10/03/2027 em Serrinha.
const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });
const attendant = await createUser(db, "ATTENDANT");
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const headers = { cookie: attendant.cookie };
const get = (url: string) => app.inject({ url, headers });
const post = (payload: object) =>
  app.inject({ method: "POST", url: "/admin/bookings", headers, payload });
const changeDates = (id: string, startDate: string, endDate: string) =>
  app.inject({
    method: "PUT",
    url: `/admin/bookings/${id}/dates`,
    headers,
    payload: { startDate, endDate },
  });
const day = (date: string) => new Date(`${date}T00:00:00Z`);

async function setup(units = 1) {
  const model = await createModel(db, { units: Array(units).fill("AVAILABLE") });
  const bikes = model.bikes.toSorted((a, b) => (a.plate < b.plate ? -1 : 1));
  const [bike] = bikes;
  if (!bike) throw new Error("sem moto");
  const book = (changes: object = {}) =>
    db.booking.create({
      data: { ...bookingRow(model.id), status: "CONFIRMED", bikeId: bike.id, ...changes },
    });
  return { model, bike, bikes, book };
}

const counterInput = (bikeId: string, changes: object = {}) => ({
  idempotencyKey: randomUUID(),
  bikeId,
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  name: "Pessoa Fictícia",
  phone: randomPhone(),
  expectedTotalCents: 30000,
  ...changes,
});

test.each([
  ["GET", "/admin/bookings/latest"],
  ["GET", "/admin/free-bikes?startDate=2027-03-10&endDate=2027-03-15"],
  ["POST", "/admin/bookings"],
  ["PUT", `/admin/bookings/${randomUUID()}/dates`],
] as const)("%s %s é só da equipe", async (method, url) => {
  const customer = await createUser(db, "CUSTOMER");
  const call = (cookie: string) => app.inject({ method, url, headers: { cookie } });
  expect((await call("")).statusCode).toBe(401);
  expect((await call(customer.cookie)).statusCode).toBe(403);
});

test("prorroga a locação na rua e refaz o total com os preços do pedido", async () => {
  const { model, book } = await setup();
  const { id } = await book({ status: "ACTIVE", weeklyCents: 35000, monthlyCents: 120000 });
  // A tabela mudou depois: não vale para locação já feita.
  await db.bikeModel.update({ where: { id: model.id }, data: { dailyCents: 9999 } });

  const response = await changeDates(id, "2027-03-10", "2027-03-18");
  const booking: AdminBookingDetail = response.json();
  expect(booking).toMatchObject({
    status: "ACTIVE",
    endDate: "2027-03-18",
    weeks: 1,
    dailies: 1,
    totalCents: 41000,
  });
  expect(booking.history[0]).toMatchObject({
    action: "dates",
    plate: null,
    dates: { startDate: "2027-03-10", endDate: "2027-03-18", totalCents: 41000 },
  });
  const log = await db.auditLog.findFirstOrThrow({ where: { entityId: id } });
  expect(log).toMatchObject({
    userId: attendant.id,
    changes: { dates: { before: { endDate: "2027-03-15", totalCents: 30000 } } },
  });
  expect(JSON.stringify(log)).not.toContain("Fictícia");
});

test("prorrogar por cima de outra reserva é recusado e diz qual é", async () => {
  const { book } = await setup();
  const { id } = await book({ status: "ACTIVE" });
  const next = await book({ startDate: day("2027-03-16"), endDate: day("2027-03-20") });
  // Até o dia em que a outra começa, pode (RP-01).
  expect((await changeDates(id, "2027-03-10", "2027-03-16")).statusCode).toBe(200);
  const refused = await changeDates(id, "2027-03-10", "2027-03-17");
  expect(refused.statusCode).toBe(409);
  expect(refused.json().code).toBe("BIKE_UNAVAILABLE");
  expect(refused.json().message).toContain("16/03/2027");
  expect(refused.json().message).toContain(next.code);
  const kept = await db.booking.findUniqueOrThrow({ where: { id } });
  expect(kept.endDate).toEqual(day("2027-03-16"));
});

test("locação atrasada é regularizada com a nova devolução", async () => {
  const { book } = await setup();
  const { id } = await book({
    status: "ACTIVE",
    startDate: day("2027-03-01"),
    endDate: day("2027-03-05"),
  });
  const response = await changeDates(id, "2027-03-01", "2027-03-11");
  expect(response.json()).toMatchObject({ isLate: false, dailies: 10 });
});

test("reserva que ainda não saiu passa para outra moto livre quando a dela não está", async () => {
  const { bike, bikes, book } = await setup(2);
  const { id } = await book();
  await book({ startDate: day("2027-03-20"), endDate: day("2027-03-25") });
  const moved = await changeDates(id, "2027-03-20", "2027-03-22");
  expect(moved.json()).toMatchObject({ plate: bikes[1]?.plate, totalCents: 12000 });
  expect(moved.json().history[0]).toMatchObject({ plate: bikes[1]?.plate });

  await db.booking.updateMany({ where: { id }, data: { bikeId: bike.id, status: "CANCELLED" } });
  expect((await changeDates(id, "2027-03-21", "2027-03-23")).statusCode).toBe(409);
});

test("sem nenhuma moto livre nas datas novas, a reserva fica como estava", async () => {
  const { book } = await setup();
  const { id } = await book();
  await book({ startDate: day("2027-03-20"), endDate: day("2027-03-25") });
  expect((await changeDates(id, "2027-03-19", "2027-03-21")).statusCode).toBe(409);
  expect((await get(`/admin/bookings/${id}`)).json()).toMatchObject({ startDate: "2027-03-10" });
  expect(await db.auditLog.count({ where: { entityId: id } })).toBe(0);
});

test("pedido sem resposta muda de data sem prender moto", async () => {
  const { book } = await setup();
  const { id } = await book({ status: "PENDING", bikeId: null });
  const response = await changeDates(id, "2027-03-12", "2027-03-13");
  expect(response.json()).toMatchObject({ status: "PENDING", plate: null, totalCents: 6000 });
});

test.each([
  ["CONFIRMED", "2027-03-10", "2027-03-15", "endDate"],
  ["CONFIRMED", "2027-03-09", "2027-03-15", "startDate"],
  ["CONFIRMED", "2027-03-12", "2027-03-12", "endDate"],
  ["CONFIRMED", "2027-03-10", "2028-03-10", "endDate"],
  ["ACTIVE", "2027-03-11", "2027-03-15", "startDate"],
  ["ACTIVE", "2027-03-10", "2027-03-10", "endDate"],
] as const)("%s não aceita de %s a %s", async (status, start, end, field) => {
  const { book } = await setup();
  const { id } = await book({ status });
  const response = await changeDates(id, start, end);
  expect(response.statusCode).toBe(400);
  expect(response.json().fields).toHaveProperty(field);
});

test("prorrogar e reservar a mesma moto ao mesmo tempo: só um vale", async () => {
  const { bike, book } = await setup();
  const { id } = await book({ status: "ACTIVE" });
  const responses = await Promise.all([
    changeDates(id, "2027-03-10", "2027-03-20"),
    post(counterInput(bike.id, { startDate: "2027-03-16", endDate: "2027-03-21" })),
  ]);
  const codes = responses.map(({ statusCode }) => statusCode);
  expect(codes.filter((code) => code === 409)).toHaveLength(1);
  expect(codes.filter((code) => code < 300)).toHaveLength(1);
});

test("locação de balcão nasce confirmada, com moto, autor e origem", async () => {
  const { model, bike } = await setup();
  // Fora do site também aluga na loja.
  await db.bikeModel.update({ where: { id: model.id }, data: { isActive: false } });
  const free = await get("/admin/free-bikes?startDate=2027-03-10&endDate=2027-03-15");
  expect(free.json().models).toContainEqual({
    id: model.id,
    name: model.name,
    rates: { dailyCents: 6000, weeklyCents: 35000, monthlyCents: 120000 },
    bikes: [{ id: bike.id, plate: bike.plate }],
  });

  const response = await post(counterInput(bike.id));
  expect(response.statusCode).toBe(201);
  const { id } = response.json();
  expect((await get(`/admin/bookings/${id}`)).json()).toMatchObject({
    status: "CONFIRMED",
    plate: bike.plate,
    totalCents: 30000,
    customerName: "Pessoa Fictícia",
    actions: ["swap", "cancel", "pickUp"],
    history: [{ action: "create", userName: "Equipe de teste" }],
  });
  const log = await db.auditLog.findFirstOrThrow({ where: { entityId: id } });
  expect(JSON.stringify(log)).not.toContain("Fictícia");
  const later = await get("/admin/free-bikes?startDate=2027-03-14&endDate=2027-03-16");
  expect(later.body).not.toContain(bike.id);
});

test("o mesmo envio repetido ao mesmo tempo registra uma locação só", async () => {
  const { bike } = await setup();
  const input = counterInput(bike.id);
  const responses = await Promise.all([post(input), post(input), post(input)]);
  expect(responses.map(({ statusCode }) => statusCode)).toEqual([201, 201, 201]);
  expect(new Set(responses.map((response) => response.json().id)).size).toBe(1);
  expect(await db.booking.count({ where: { bikeId: bike.id } })).toBe(1);
  const other = await post({ ...input, name: "Outra Pessoa" });
  expect(other.json().code).toBe("IDEMPOTENCY_KEY_REUSED");
});

test("balcão recusa moto ocupada, em manutenção, preço velho e data passada", async () => {
  const { bike, bikes, book } = await setup(2);
  await book();
  expect((await post(counterInput(bike.id))).json().code).toBe("BIKE_UNAVAILABLE");
  const second = bikes[1]?.id ?? "";
  const stale = await post(counterInput(second, { expectedTotalCents: 1 }));
  expect(stale.json().code).toBe("PRICE_CHANGED");
  const past = await post(counterInput(second, { startDate: "2027-03-09" }));
  expect(past.json().fields).toHaveProperty("startDate");
  await db.bike.update({ where: { id: second }, data: { status: "MAINTENANCE" } });
  expect((await post(counterInput(second))).json().code).toBe("BIKE_UNAVAILABLE");
});

test("o aviso traz o pedido mais novo do site, não o de balcão nem o vencido", async () => {
  const { model, bike } = await setup();
  const at = (seconds: number) => new Date(NOW.getTime() + 1e9 + seconds * 1000);
  const newest = await db.booking.create({ data: { ...bookingRow(model.id), createdAt: at(1) } });
  await db.booking.create({
    data: {
      ...bookingRow(model.id),
      startDate: day("2027-03-01"),
      endDate: day("2027-03-05"),
      createdAt: at(2),
    },
  });
  expect((await post(counterInput(bike.id))).statusCode).toBe(201);
  expect((await get("/admin/bookings/latest")).json()).toEqual({
    latest: { id: newest.id, modelName: model.name, createdAt: at(1).toISOString() },
  });
});

test("disputa pela mesma moto termina em resposta clara, nunca em erro interno", async () => {
  for (let round = 0; round < 15; round++) {
    const { bike, bikes, book } = await setup(2);
    const spare = bikes[1]?.id ?? "";
    // Só a segunda moto serve nas datas novas, e três pessoas a querem ao mesmo tempo.
    await book({ startDate: day("2027-03-20"), endDate: day("2027-03-25") });
    const { id } = await book();
    const pending = await book({
      status: "PENDING",
      bikeId: null,
      startDate: day("2027-03-20"),
      endDate: day("2027-03-25"),
    });
    const responses = await Promise.all([
      changeDates(id, "2027-03-20", "2027-03-25"),
      post(counterInput(spare, { startDate: "2027-03-20", endDate: "2027-03-25" })),
      app.inject({
        method: "POST",
        url: `/admin/bookings/${pending.id}/status`,
        headers,
        payload: { action: "confirm", bikeId: spare },
      }),
    ]);
    const codes = responses.map(({ statusCode }) => statusCode);
    expect(codes.filter((code) => code < 300)).toHaveLength(1);
    expect(codes.filter((code) => code === 409)).toHaveLength(2);
    expect(bike.id).not.toBe(spare);
  }
});

test("mudar as datas nunca deixa a reserva em moto inativada no mesmo instante", async () => {
  const boss = await createUser(db);
  for (let round = 0; round < 15; round++) {
    const { bikes, book } = await setup(2);
    const spare = bikes[1]?.id ?? "";
    await book({ startDate: day("2027-03-20"), endDate: day("2027-03-25") });
    const { id } = await book();
    await Promise.all([
      changeDates(id, "2027-03-20", "2027-03-25"),
      app.inject({
        method: "PUT",
        url: `/admin/bikes/${spare}/status`,
        headers: { cookie: boss.cookie },
        payload: { status: "INACTIVE" },
      }),
    ]);
    const { bike } = await db.booking.findUniqueOrThrow({ where: { id }, include: { bike: true } });
    expect(bike?.status).toBe("AVAILABLE");
  }
});

test("locação de balcão não gasta o limite de pedidos pelo site", async () => {
  const { model, book } = await setup();
  const phone = randomPhone();
  for (let i = 0; i < 5; i++) {
    await book({ status: "COMPLETED", customerPhone: phone, createdAt: NOW });
  }
  const payload = bookingInput(model.slug, { phone });
  expect((await app.inject({ method: "POST", url: "/bookings", payload })).statusCode).toBe(201);
});
