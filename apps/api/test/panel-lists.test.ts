import { randomInt } from "node:crypto";
import type { AuditEntry, Customer } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { TEST_DATABASE_URL } from "./database.ts";
import { bookingRow, createModel, createUser, PASSWORD, randomPhone, testApp } from "./support.ts";

// Hoje é 10/03/2027 em Serrinha.
const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });
const { cookie } = await createUser(db);
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const day = (date: string) => new Date(`${date}T00:00:00Z`);
const get = (url: string) => app.inject({ url, headers: { cookie } });
const post = (url: string, payload: object, session = cookie) =>
  app.inject({ method: "POST", url, headers: { cookie: session }, payload });

test.each([
  ["GET", "/admin/agenda?startDate=2027-03-10"],
  ["GET", "/admin/audit"],
  ["POST", "/admin/customers/search"],
] as const)("%s %s exige administrador", async (method, url) => {
  const customer = await createUser(db, "CUSTOMER");
  const send = (header: string) => app.inject({ method, url, headers: { cookie: header } });
  expect((await send("")).statusCode).toBe(401);
  expect((await send(customer.cookie)).statusCode).toBe(403);
});

/** A agenda é do banco inteiro: percorre as páginas atrás das motos deste modelo. */
async function agendaOf(modelId: string, startDate: string) {
  const bikes = await db.bike.findMany({ where: { modelId }, orderBy: { plate: "asc" } });
  const found = [];
  for (let page = 1; ; page++) {
    const { items } = (await get(`/admin/agenda?startDate=${startDate}&page=${page}`)).json();
    if (items.length === 0) return found;
    found.push(...items.filter(({ id }: { id: string }) => bikes.some((bike) => bike.id === id)));
  }
}

test("a agenda traz o que ocupa as motos nos 14 dias, e a atrasada mesmo fora deles", async () => {
  const model = await createModel(db, { units: ["AVAILABLE", "MAINTENANCE", "INACTIVE"] });
  const bikeId = model.bikes.find(({ status }) => status === "AVAILABLE")?.id ?? "";
  const book = (status: "PENDING" | "CONFIRMED" | "ACTIVE", start: string, end: string) =>
    db.booking.create({
      data: { ...bookingRow(model.id), bikeId, status, startDate: day(start), endDate: day(end) },
    });
  const late = await book("ACTIVE", "2027-03-01", "2027-03-05");
  const inside = await book("CONFIRMED", "2027-03-22", "2027-03-25");
  await book("PENDING", "2027-03-15", "2027-03-18");
  await book("CONFIRMED", "2027-03-25", "2027-03-28");

  const items = await agendaOf(model.id, "2027-03-10");
  expect(items.map(({ status }) => status).sort()).toEqual(["AVAILABLE", "MAINTENANCE"]);
  const bookings = items.find(({ id }) => id === bikeId)?.bookings;
  expect(bookings).toMatchObject([
    { id: late.id, isLate: true },
    { id: inside.id, isLate: false },
  ]);
});

const search = async (text: string): Promise<{ items: Customer[]; total: number }> =>
  (await post("/admin/customers/search", { search: text })).json();

test("a agenda recusa data fora do intervalo", async () => {
  for (const date of ["0000-01-05", "2019-12-31", "2100-01-02"]) {
    expect((await get(`/admin/agenda?startDate=${date}`)).statusCode).toBe(400);
  }
});

test("cliente aparece uma vez, com o nome mais recente e a conta de locações", async () => {
  const { id: modelId, bikes } = await createModel(db);
  const surname = `Ficticio${randomInt(1e9)}`;
  const phone = randomPhone();
  const row = { ...bookingRow(modelId), customerPhone: phone, bikeId: bikes[0]?.id ?? "" };
  const add = (changes: object) =>
    db.booking.create({ data: { ...row, ...idsOf(modelId), ...changes } });
  await add({ customerName: "Nome antigo", status: "COMPLETED", createdAt: day("2027-01-01") });
  const last = await add({ customerName: `João ${surname}`, createdAt: day("2027-02-01") });

  for (const text of [`joao ${surname}`, `JOÃO ${surname}`, phone.slice(3)]) {
    expect(await search(text)).toEqual({
      items: [
        {
          phone,
          name: `João ${surname}`,
          bookings: 2,
          rentals: 1,
          lastStartDate: "2027-03-10",
          lastBookingId: last.id,
        },
      ],
      total: 1,
    });
  }
  const detail = await get(`/admin/bookings/${last.id}`);
  expect(detail.json().otherBookings).toMatchObject([{ customerName: "Nome antigo" }]);
});

const idsOf = (modelId: string) => {
  const { code, idempotencyKey } = bookingRow(modelId);
  return { code, idempotencyKey };
};

test.each(["Iñigo Muñoz", "João Muñoz".normalize("NFD")])(
  "acha %s como se digita",
  async (name) => {
    const { id: modelId } = await createModel(db);
    const customerName = `${name} ${randomInt(1e9)}`;
    await db.booking.create({ data: { ...bookingRow(modelId), customerName } });
    const plain = customerName.normalize("NFD").replace(/\p{M}/gu, "");
    for (const text of [customerName, customerName.normalize("NFC"), plain.toUpperCase()]) {
      expect((await search(text)).total).toBe(1);
    }
  },
);

test("curinga digitado na busca não vale como curinga e contato apagado não aparece", async () => {
  const { id: modelId } = await createModel(db);
  await db.booking.create({ data: { ...bookingRow(modelId), customerPhone: null } });
  expect((await search("%")).total).toBe(0);
  expect((await search("_")).total).toBe(0);
  expect((await search("'; DROP TABLE x; --")).total).toBe(0);
  const all = await search("");
  expect(all.items.every(({ phone }) => phone)).toBe(true);
});

test("o histórico mostra quem fez, o nome do que já foi excluído e nenhum dado de cliente", async () => {
  const create = await post("/admin/bike-models", {
    name: `Some ${randomInt(1e9)}`,
    category: "",
    tagline: "",
    dailyCents: 8000,
    weeklyCents: null,
    monthlyCents: null,
  });
  const { id, name } = create.json();
  await app.inject({ method: "DELETE", url: `/admin/bike-models/${id}`, headers: { cookie } });
  const model = await createModel(db);
  const booking = await db.booking.create({ data: bookingRow(model.id) });
  await post(`/admin/bookings/${booking.id}/status`, { action: "decline" });

  // Outros testes também escrevem no histórico ao mesmo tempo.
  const entries: AuditEntry[] = [];
  for (let page = 1; page <= 5; page++) {
    entries.push(...(await get(`/admin/audit?page=${page}`)).json().items);
  }
  expect(entries.filter(({ entityId }) => entityId === id)).toMatchObject([
    { action: "delete", subject: name, exists: false, userName: "Equipe de teste" },
    { action: "create", subject: name, exists: false, after: { dailyCents: 8000 } },
  ]);
  expect(entries.find(({ entityId }) => entityId === booking.id)).toMatchObject({
    subject: booking.code,
    exists: true,
    before: { status: "PENDING" },
    after: { status: "DECLINED" },
  });
  expect(JSON.stringify(entries)).not.toContain(booking.customerPhone);
});

test("troca a senha, derruba as outras sessões e mantém a atual", async () => {
  const user = await createUser(db);
  const login = (password: string) => post("/auth/login", { email: user.email, password }, "");
  const other = String((await login(PASSWORD)).headers["set-cookie"]).split(";")[0] ?? "";
  const change = (currentPassword: string, newPassword: string) =>
    post("/auth/password", { currentPassword, newPassword }, user.cookie);
  const me = (session: string) => app.inject({ url: "/auth/me", headers: { cookie: session } });

  const wrong = await change("errada", "uma senha bem longa");
  expect(wrong.statusCode).toBe(400);
  expect(wrong.json().fields).toHaveProperty("currentPassword");
  expect((await change(PASSWORD, "curta")).json().fields).toHaveProperty("newPassword");
  expect((await me(other)).statusCode).toBe(200);

  expect((await change(PASSWORD, "uma senha bem longa")).statusCode).toBe(204);
  expect((await me(user.cookie)).statusCode).toBe(200);
  expect((await me(other)).statusCode).toBe(401);
  expect((await login(PASSWORD)).statusCode).toBe(401);
  expect((await login("uma senha bem longa")).statusCode).toBe(200);

  const [log] = (await get("/admin/audit"))
    .json()
    .items.filter(({ entityId }: AuditEntry) => entityId === user.id);
  expect(log).toMatchObject({ action: "password", entity: "USER", subject: "Equipe de teste" });
  expect(log).toMatchObject({ before: {}, after: {} });
});
