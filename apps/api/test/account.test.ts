import { randomUUID } from "node:crypto";
import type { MyBooking } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { deleteExpiredPersonalData } from "../src/cleanup.ts";
import { MAX_ATTEMPTS } from "../src/modules/auth/service.ts";
import { TEST_DATABASE_URL } from "./database.ts";
import {
  bookingInput,
  bookingRow,
  createModel,
  createUser,
  NOW,
  PASSWORD,
  randomIp,
  randomPhone,
  testApp,
} from "./support.ts";

// Hoje é 10/03/2027 em Serrinha.
const db = createDatabase(TEST_DATABASE_URL);
let now = NOW;
const app = await testApp({ db, now: () => now });
const admin = await createUser(db);
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const day = (date: string) => new Date(`${date}T00:00:00Z`);
const get = (url: string, cookie: string) => app.inject({ url, headers: { cookie } });
const post = (url: string, payload: object = {}, cookie = "") =>
  app.inject({
    method: "POST",
    url,
    headers: { cookie, "x-forwarded-for": randomIp() },
    payload,
  });
const cookieOf = (response: { headers: Record<string, unknown> }) =>
  String(response.headers["set-cookie"]).split(";")[0] ?? "";

const newAccount = () => ({
  name: "Pessoa Fictícia",
  phone: randomPhone(),
  email: `${randomUUID()}@example.com`,
  password: "moto verde 7",
});

async function createCustomer() {
  const data = newAccount();
  const response = await post("/auth/register", data);
  expect(response.statusCode).toBe(201);
  const { id } = await db.user.findUniqueOrThrow({ where: { email: data.email } });
  return { ...data, id, cookie: cookieOf(response) };
}

/** Pedido gravado direto no banco, ligado ou não à conta. */
async function createBooking(customerId: string | null, changes: object = {}) {
  const model = await createModel(db);
  const data = { ...bookingRow(model.id), customerId, ...changes };
  return db.booking.create({ data });
}

test("cria a conta, entra e muda os próprios dados", async () => {
  const customer = await createCustomer();
  const { name, email, phone } = customer;
  expect((await get("/account", customer.cookie)).json()).toEqual({ name, email, phone });
  expect((await get("/auth/me", customer.cookie)).json().role).toBe("CUSTOMER");

  const changed = await app.inject({
    method: "PUT",
    url: "/account",
    headers: { cookie: customer.cookie },
    payload: {
      name: "Outro Nome",
      phone: "(75) 90000-1234",
      password: customer.password,
      email: "x@example.com",
      role: "ADMIN",
    },
  });
  expect(changed.json()).toEqual({ name: "Outro Nome", email, phone: "+5575900001234" });
  expect((await get("/auth/me", customer.cookie)).json().role).toBe("CUSTOMER");
});

test.each([
  ["email", { email: "sem-arroba" }],
  ["phone", { phone: "123" }],
  ["name", { name: " " }],
  ["password", { password: "curta" }],
  ["password", { password: "123456789" }],
  ["password", { password: "Senha12345" }],
])("cadastro aponta %s inválido", async (field, change) => {
  const response = await post("/auth/register", { ...newAccount(), ...change });
  expect(response.statusCode).toBe(400);
  expect(response.json().fields).toHaveProperty(field);
});

test("e-mail repetido é recusado, também em cadastros simultâneos, e ninguém vira equipe", async () => {
  const data = { ...newAccount(), role: "ADMIN" };
  const responses = await Promise.all([1, 2, 3].map(() => post("/auth/register", data)));
  expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409, 409]);
  const again = await post("/auth/register", { ...data, email: data.email.toUpperCase() });
  expect(again.json().fields).toHaveProperty("email");
  const user = await db.user.findUniqueOrThrow({ where: { email: data.email } });
  expect(user.role).toBe("CUSTOMER");
});

const ID = randomUUID();
test.each([
  ["GET", "/account"],
  ["PUT", "/account"],
  ["GET", "/account/bookings"],
  ["GET", `/account/bookings/${ID}`],
  ["POST", `/account/bookings/${ID}/cancel`],
  ["POST", "/account/bookings/claim"],
  ["POST", "/account/delete"],
] as const)("%s %s é só do cliente", async (method, url) => {
  const send = (cookie: string) => app.inject({ method, url, headers: { cookie } });
  expect((await send("")).statusCode).toBe(401);
  expect((await send(admin.cookie)).statusCode).toBe(403);
});

test("a reserva de outra pessoa não existe para mim, nem com o meu WhatsApp", async () => {
  const [me, other] = await Promise.all([createCustomer(), createCustomer()]);
  const theirs = await createBooking(other.id, { customerPhone: me.phone });
  const loose = await createBooking(null, { customerPhone: me.phone });

  for (const { id } of [theirs, loose]) {
    expect((await get(`/account/bookings/${id}`, me.cookie)).statusCode).toBe(404);
    const cancel = await post(`/account/bookings/${id}/cancel`, {}, me.cookie);
    expect(cancel.statusCode).toBe(404);
  }
  const claim = { idempotencyKey: theirs.idempotencyKey };
  expect((await post("/account/bookings/claim", claim, me.cookie)).statusCode).toBe(404);
  const list = (await get("/account/bookings", me.cookie)).json();
  expect(list).toEqual({ current: [], past: [], pastTotal: 0 });
  const unchanged = await db.booking.findUniqueOrThrow({ where: { id: theirs.id } });
  expect(unchanged).toMatchObject({ status: "PENDING", customerId: other.id });
});

test("pedido feito com a conta entra na lista; feito sem ela, só com a chave de envio", async () => {
  const customer = await createCustomer();
  const model = await createModel(db);
  const withAccount = bookingInput(model.slug);
  const without = bookingInput(model.slug);
  const linked = await post("/bookings", withAccount, customer.cookie);
  expect(linked.json()).toMatchObject({ inAccount: true });
  expect((await post("/bookings", withAccount)).json()).toMatchObject({ inAccount: false });
  expect((await post("/bookings", without)).json()).toMatchObject({ inAccount: false });
  // Sessão inválida ou da equipe não impede de pedir.
  expect((await post("/bookings", bookingInput(model.slug), admin.cookie)).statusCode).toBe(201);
  expect(await db.booking.count({ where: { modelId: model.id, customerId: { not: null } } })).toBe(
    1,
  );

  const claim = () =>
    post("/account/bookings/claim", { idempotencyKey: without.idempotencyKey }, customer.cookie);
  expect((await claim()).statusCode).toBe(204);
  expect((await claim()).statusCode).toBe(204);
  const { current } = (await get("/account/bookings", customer.cookie)).json();
  expect(current).toHaveLength(2);
  expect(JSON.stringify(current)).not.toContain(without.idempotencyKey);
});

test("a chave de envio deixa de valer depois de um dia", async () => {
  const customer = await createCustomer();
  const { idempotencyKey } = await createBooking(null, { createdAt: day("2027-03-09") });
  const claim = await post("/account/bookings/claim", { idempotencyKey }, customer.cookie);
  expect(claim.statusCode).toBe(404);
});

test("separa as atuais do histórico e mostra a placa só depois da retirada", async () => {
  const { id, cookie } = await createCustomer();
  const book = async (status: string, startDate: string, endDate: string) => {
    const model = await createModel(db);
    const bikeId = status === "PENDING" ? null : (model.bikes[0]?.id ?? null);
    const dates = { startDate: day(startDate), endDate: day(endDate) };
    const data = { ...bookingRow(model.id), customerId: id, bikeId, ...dates };
    return db.booking.create({ data: { ...data, status: status as "PENDING" } });
  };
  await book("PENDING", "2027-03-20", "2027-03-22");
  await book("CONFIRMED", "2027-03-15", "2027-03-18");
  await book("ACTIVE", "2027-03-01", "2027-03-05");
  await book("COMPLETED", "2027-02-01", "2027-02-05");
  await book("PENDING", "2027-03-05", "2027-03-10");

  const { current, past, pastTotal } = (await get("/account/bookings", cookie)).json();
  const pick = ({ status, isLate, isExpired, canCancel, plate }: MyBooking) => [
    status,
    { isLate, isExpired, canCancel, hasPlate: plate !== null },
  ];
  const plain = { isLate: false, isExpired: false, canCancel: false, hasPlate: false };
  expect(current.map(pick)).toEqual([
    ["ACTIVE", { ...plain, isLate: true, hasPlate: true }],
    ["CONFIRMED", plain],
    ["PENDING", { ...plain, canCancel: true }],
  ]);
  expect(past.map(pick)).toEqual([
    ["PENDING", { ...plain, isExpired: true }],
    ["COMPLETED", { ...plain, hasPlate: true }],
  ]);
  expect(pastTotal).toBe(2);
});

test("cancela o pedido sem resposta; o painel mostra que foi o cliente, sem o nome", async () => {
  const customer = await createCustomer();
  const booking = await createBooking(customer.id);
  const cancel = () => post(`/account/bookings/${booking.id}/cancel`, {}, customer.cookie);
  expect((await cancel()).json()).toMatchObject({ status: "CANCELLED", canCancel: false });
  expect((await cancel()).statusCode).toBe(409);
  const detail = (await get(`/admin/bookings/${booking.id}`, admin.cookie)).json();
  expect(detail).toMatchObject({ hasAccount: true, history: [{ userName: "Cliente" }] });
});

test("confirmar e cancelar ao mesmo tempo: só um vale", async () => {
  const customer = await createCustomer();
  for (let round = 0; round < 5; round++) {
    const booking = await createBooking(customer.id);
    const bike = await db.bike.findFirstOrThrow({ where: { modelId: booking.modelId } });
    const confirm = { action: "confirm", bikeId: bike.id };
    const responses = await Promise.all([
      post(`/account/bookings/${booking.id}/cancel`, {}, customer.cookie),
      post(`/admin/bookings/${booking.id}/status`, confirm, admin.cookie),
    ]);
    expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([200, 409]);
  }
});

test("o link da equipe troca a senha uma vez e derruba as sessões", async () => {
  const customer = await createCustomer();
  // O WhatsApp do pedido é de outra pessoa: o link vai ao da conta.
  const booking = await createBooking(customer.id);
  const link = () => post("/admin/password-link", { bookingId: booking.id }, admin.cookie);
  const reset = (token: string, password = "uma nova senha") =>
    post("/auth/reset-password", { token, password });

  const first = (await link()).json();
  const { token, phone } = (await link()).json();
  expect(phone).toBe(customer.phone);
  expect((await reset(first.token)).statusCode).toBe(409);
  expect((await reset(token, "curta")).statusCode).toBe(400);

  const uses = await Promise.all([reset(token), reset(token), reset(token)]);
  expect(uses.map(({ statusCode }) => statusCode).sort()).toEqual([204, 409, 409]);
  expect((await get("/account", customer.cookie)).statusCode).toBe(401);
  const { email } = customer;
  expect((await post("/auth/login", { email, password: customer.password })).statusCode).toBe(401);
  expect((await post("/auth/login", { email, password: "uma nova senha" })).statusCode).toBe(200);

  const audit = await get("/admin/audit", admin.cookie);
  expect(audit.body).not.toContain(customer.email);
  expect(audit.json().items).toContainEqual(
    expect.objectContaining({ action: "passwordLink", entityId: customer.id, subject: "Cliente" }),
  );
});

test("o link vence em 24 horas e só existe para pedido com conta de cliente", async () => {
  const customer = await createCustomer();
  const booking = await createBooking(customer.id);
  const link = (body: object, cookie = admin.cookie) => post("/admin/password-link", body, cookie);
  expect((await link({ bookingId: booking.id }, customer.cookie)).statusCode).toBe(403);
  const loose = await createBooking(null);
  expect((await link({ bookingId: loose.id })).statusCode).toBe(404);
  expect((await link({ bookingId: randomUUID() })).statusCode).toBe(404);

  expect((await link({ email: admin.email })).statusCode).toBe(404);

  const { token } = (await link({ email: ` ${customer.email.toUpperCase()}` })).json();
  now = new Date(NOW.getTime() + 24 * 3600_000 + 1);
  const late = await post("/auth/reset-password", { token, password: "uma nova senha" });
  now = NOW;
  expect(late.statusCode).toBe(409);
});

test("a senha da equipe continua com 12 caracteres no mínimo", async () => {
  const change = { currentPassword: PASSWORD, newPassword: "moto verde" };
  const response = await post("/auth/password", change, admin.cookie);
  expect(response.json().fields.newPassword).toContain("12");
});

test("excluir a conta apaga os dados dela e mantém o contato só da locação feita", async () => {
  const customer = await createCustomer();
  const bike = async () => {
    const model = await createModel(db);
    return { modelId: model.id, bikeId: model.bikes[0]?.id ?? "" };
  };
  const rental = await createBooking(customer.id, { ...(await bike()), status: "COMPLETED" });
  const declined = await createBooking(customer.id, { status: "DECLINED" });
  const open = await createBooking(customer.id);
  const remove = (password: string) => post("/account/delete", { password }, customer.cookie);

  expect((await remove("errada")).json().fields).toHaveProperty("password");
  expect((await remove(customer.password)).statusCode).toBe(409);
  await post(`/account/bookings/${open.id}/cancel`, {}, customer.cookie);
  expect((await remove(customer.password)).statusCode).toBe(204);

  expect((await get("/account", customer.cookie)).statusCode).toBe(401);
  const user = await db.user.findUniqueOrThrow({ where: { id: customer.id } });
  expect(JSON.stringify(user)).not.toMatch(new RegExp(`${customer.email}|${customer.name}`));
  expect(user).toMatchObject({ phone: null, isActive: false });
  const find = (id: string) => db.booking.findUniqueOrThrow({ where: { id } });
  expect(await find(rental.id)).toMatchObject({
    customerId: null,
    customerPhone: rental.customerPhone,
  });
  for (const { id } of [declined, open]) {
    expect(await find(id)).toMatchObject({
      customerId: null,
      customerName: null,
      customerPhone: null,
    });
  }
  // O e-mail fica livre para outra conta.
  const { id: _, cookie: __, ...data } = customer;
  expect((await post("/auth/register", data)).statusCode).toBe(201);
  expect((await post("/auth/login", { email: user.email, password: "" })).statusCode).toBe(400);
});

test("o contato da locação concluída é apagado depois de 5 anos", async () => {
  const model = await createModel(db);
  const completed = (endDate: string) =>
    createBooking(null, {
      modelId: model.id,
      bikeId: model.bikes[0]?.id,
      status: "COMPLETED",
      startDate: new Date(day(endDate).getTime() - 86_400_000),
      endDate: day(endDate),
    });
  // Datas antigas para não mexer nos dados dos outros testes.
  const old = await completed("2010-03-09");
  const recent = await completed("2010-03-11");
  // Devolvida com um ano de atraso: o prazo conta da devolução de verdade.
  const late = await completed("2010-03-05");
  await db.booking.update({ where: { id: late.id }, data: { returnedAt: day("2011-03-05") } });
  await deleteExpiredPersonalData(db, new Date("2015-03-10T12:00:00Z"));
  const phoneOf = async (id: string) =>
    (await db.booking.findUniqueOrThrow({ where: { id } })).customerPhone;
  expect(await phoneOf(old.id)).toBeNull();
  expect(await phoneOf(late.id)).toBe(late.customerPhone);
  expect(await phoneOf(recent.id)).toBe(recent.customerPhone);
});

const changeAccount = (cookie: string, payload: object) =>
  app.inject({
    method: "PUT",
    url: "/account",
    headers: { cookie, "x-forwarded-for": randomIp() },
    payload,
  });

test("mudar o WhatsApp exige a senha; mudar só o nome, não", async () => {
  const { cookie, phone, password } = await createCustomer();
  expect((await changeAccount(cookie, { name: "Novo", phone })).statusCode).toBe(200);
  const other = { name: "Novo", phone: randomPhone() };
  const { fields } = (await changeAccount(cookie, other)).json();
  expect(fields).toEqual({ password: "Digite sua senha." });
  const wrong = await changeAccount(cookie, { ...other, password: "errada" });
  expect(wrong.json().fields).toHaveProperty("password");
  expect((await changeAccount(cookie, { ...other, password })).statusCode).toBe(200);
});

test("só o último link vale, e trocar a senha ou o WhatsApp anula o que existir", async () => {
  const customer = await createCustomer();
  const link = () => post("/admin/password-link", { email: customer.email }, admin.cookie);
  const count = () => db.passwordReset.count({ where: { userId: customer.id } });
  await Promise.all([link(), link(), link(), link()]);
  expect(await count()).toBe(1);
  const { name, password } = customer;
  await changeAccount(customer.cookie, { name, phone: randomPhone(), password });
  expect(await count()).toBe(0);
  await link();
  const change = { currentPassword: password, newPassword: "outra moto 9" };
  expect((await post("/auth/password", change, customer.cookie)).statusCode).toBe(204);
  expect(await count()).toBe(0);
});

test("nada volta para a conta excluída, mesmo ao mesmo tempo", async () => {
  const model = await createModel(db);
  for (let round = 0; round < 6; round++) {
    const { id, cookie, password, phone } = await createCustomer();
    const input = bookingInput(model.slug);
    const loose = await createBooking(null, { createdAt: NOW });
    const [removed, others] = await Promise.all([
      post("/account/delete", { password }, cookie),
      // A conferência da senha é lenta: espera um pouco para as gravações se cruzarem.
      new Promise((resolve) => setTimeout(resolve, round * 8)).then(() =>
        Promise.all([
          changeAccount(cookie, { name: "Nome Novo", phone }),
          post("/bookings", input, cookie),
          post("/account/bookings/claim", { idempotencyKey: loose.idempotencyKey }, cookie),
        ]),
      ),
    ]);
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    const linked = await db.booking.count({ where: { customerId: id } });
    for (const { statusCode } of others) expect([200, 201, 204, 401]).toContain(statusCode);
    if (removed.statusCode === 204) {
      expect(user).toMatchObject({ name: "Conta excluída", phone: null });
      expect(linked).toBe(0);
    } else {
      expect(removed.statusCode).toBe(409);
      expect(user.isActive).toBe(true);
    }
  }
});

test("reserva confirmada e nunca retirada também perde o contato em 90 dias", async () => {
  const model = await createModel(db);
  const booking = await createBooking(null, {
    modelId: model.id,
    bikeId: model.bikes[0]?.id,
    status: "CONFIRMED",
    startDate: day("2011-01-01"),
    endDate: day("2011-01-02"),
  });
  const contactAt = async (date: string) => {
    await deleteExpiredPersonalData(db, new Date(`${date}T12:00:00Z`));
    return (await db.booking.findUniqueOrThrow({ where: { id: booking.id } })).customerPhone;
  };
  expect(await contactAt("2011-04-01")).toBe(booking.customerPhone);
  expect(await contactAt("2011-04-02")).toBeNull();
});

test("cadastro e conferências de senha têm limite de tentativas", async () => {
  const customer = await createCustomer();
  const repeat = async (method: "POST" | "PUT", url: string, payload: () => object) => {
    const ip = randomIp();
    const send = () =>
      app.inject({
        method,
        url,
        headers: { cookie: customer.cookie, "x-forwarded-for": ip },
        payload: payload(),
      });
    const responses = await Promise.all(Array.from({ length: MAX_ATTEMPTS + 2 }, send));
    return responses.filter(({ statusCode }) => statusCode === 429).length;
  };
  const { email, name } = customer;
  expect(await repeat("POST", "/auth/register", () => ({ ...newAccount(), email }))).toBe(2);
  const wrong = { currentPassword: "errada", newPassword: "outra moto 9" };
  expect(await repeat("POST", "/auth/password", () => wrong)).toBe(2);
  expect(await repeat("POST", "/account/delete", () => ({ password: "errada" }))).toBe(2);
  const phone = { name, phone: randomPhone(), password: "errada" };
  expect(await repeat("PUT", "/account", () => phone)).toBe(2);
});

test("duas trocas de senha ao mesmo tempo: só uma vale", async () => {
  const { cookie, email, password } = await createCustomer();
  const options = ["moto azul 11", "moto preta 22"];
  const results = await Promise.all(
    options.map((newPassword) =>
      post("/auth/password", { currentPassword: password, newPassword }, cookie),
    ),
  );
  const codes = results.map(({ statusCode }) => statusCode);
  expect([...codes].sort()).toEqual([204, 400]);
  const valid = options[codes.indexOf(204)];
  expect((await post("/auth/login", { email, password: valid })).statusCode).toBe(200);
});
