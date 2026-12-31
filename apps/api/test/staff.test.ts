import { randomUUID } from "node:crypto";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { saveStaff } from "../src/modules/auth/staff.ts";
import { TEST_DATABASE_URL } from "./database.ts";
import { createUser, PASSWORD, testApp } from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });
const admin = await createUser(db);
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

type Method = "GET" | "POST" | "PUT";
const call = (method: Method, url: string, payload?: object, cookie = admin.cookie) =>
  app.inject({ method, url, headers: { cookie }, ...(payload && { payload }) });
const login = (email: string, password: string) =>
  app.inject({ method: "POST", url: "/auth/login", payload: { email, password } });
const reset = (token: string, password: string) =>
  app.inject({ method: "POST", url: "/auth/reset-password", payload: { token, password } });

const newStaff = (changes: object = {}) => ({
  name: "Atendente Fictício",
  email: `${randomUUID()}@example.com`,
  role: "ATTENDANT",
  password: PASSWORD,
  ...changes,
});

const asAdmin = { role: "ADMIN", isActive: true };
const asAttendant = { role: "ATTENDANT", isActive: true };

/** Tudo o que só o administrador faz (RP-32). */
const adminOnly = [
  ["GET", "/admin/staff"],
  ["POST", "/admin/staff"],
  ["PUT", `/admin/staff/${randomUUID()}`],
  ["POST", `/admin/staff/${randomUUID()}/link`],
  ["GET", "/admin/bike-models"],
  ["POST", "/admin/bike-models"],
  ["PUT", `/admin/bikes/${randomUUID()}/status`],
  ["GET", "/admin/audit"],
] as const;

test.each(adminOnly)("%s %s recusa atendente, cliente e visitante", async (method, url) => {
  const attendant = await createUser(db, "ATTENDANT");
  const customer = await createUser(db, "CUSTOMER");
  expect((await call(method, url, undefined, attendant.cookie)).statusCode).toBe(403);
  expect((await call(method, url, undefined, customer.cookie)).statusCode).toBe(403);
  expect((await call(method, url, undefined, "")).statusCode).toBe(401);
});

test("atendente trabalha com pedidos, agenda e clientes", async () => {
  const { cookie } = await createUser(db, "ATTENDANT");
  for (const url of ["/admin/overview", "/admin/bookings", "/admin/agenda?startDate=2027-03-10"]) {
    expect((await call("GET", url, undefined, cookie)).statusCode).toBe(200);
  }
  const search = await call("POST", "/admin/customers/search", { search: "" }, cookie);
  expect(search.statusCode).toBe(200);
  expect((await call("GET", "/account/bookings", undefined, cookie)).statusCode).toBe(403);
});

test("cria o acesso, a pessoa escolhe a senha pelo link e entra", async () => {
  const data = newStaff();
  const created = await call("POST", "/admin/staff", data);
  expect(created.statusCode).toBe(201);
  const { token } = created.json();
  // A senha de quem cria não vira a da pessoa nova.
  expect((await login(data.email, PASSWORD)).statusCode).toBe(401);

  const short = await reset(token, "moto verde");
  expect(short.statusCode).toBe(400);
  expect(short.json().fields.password).toContain("12");
  expect((await reset(token, "moto verde na serra")).statusCode).toBe(204);
  expect((await reset(token, "outra senha comprida")).statusCode).toBe(409);
  const entered = await login(data.email, "moto verde na serra");
  expect(entered.json()).toMatchObject({ role: "ATTENDANT" });

  const { items } = (await call("GET", "/admin/staff")).json();
  expect(items).toContainEqual(
    expect.objectContaining({ email: data.email, role: "ATTENDANT", isActive: true }),
  );
  expect(items).toContainEqual(expect.objectContaining({ id: admin.id, isSelf: true }));
  const audit = await call("GET", "/admin/audit");
  expect(audit.body).toContain("staffCreate");
  expect(audit.body).not.toContain(data.email);
});

test("sem a senha certa de quem está logado, nada muda", async () => {
  const data = newStaff({ password: "errada" });
  const refused = await call("POST", "/admin/staff", data);
  expect(refused.statusCode).toBe(400);
  expect(refused.json().fields).toHaveProperty("password");
  expect(await db.user.count({ where: { email: data.email } })).toBe(0);

  const { id } = await createUser(db, "ATTENDANT");
  const change = { role: "ADMIN", isActive: true, expected: asAttendant, password: "errada" };
  expect((await call("PUT", `/admin/staff/${id}`, change)).statusCode).toBe(400);
  const link = await call("POST", `/admin/staff/${id}/link`, { password: "errada" });
  expect(link.statusCode).toBe(400);
  expect(await db.passwordReset.count({ where: { userId: id } })).toBe(0);
});

test("e-mail já usado, da equipe ou de cliente, é recusado no campo", async () => {
  const customer = await createUser(db, "CUSTOMER");
  for (const { email } of [admin, customer]) {
    const response = await call("POST", "/admin/staff", newStaff({ email }));
    expect(response.statusCode).toBe(409);
    expect(response.json().fields).toHaveProperty("email");
  }
  expect(await db.user.findUnique({ where: { id: customer.id } })).toMatchObject({
    role: "CUSTOMER",
  });
});

test("tirar o acesso derruba a sessão e o link; devolver libera a entrada", async () => {
  const boss = await createUser(db);
  const { id, email, cookie } = await createUser(db, "ATTENDANT");
  const url = `/admin/staff/${id}`;
  const change = async (isActive: boolean, role = "ATTENDANT") => {
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    const expected = { role: user.role, isActive: user.isActive };
    return call("PUT", url, { role, isActive, expected, password: PASSWORD }, boss.cookie);
  };
  const link = await call("POST", `${url}/link`, { password: PASSWORD }, boss.cookie);

  expect((await change(false)).statusCode).toBe(204);
  expect((await call("GET", "/admin/overview", undefined, cookie)).statusCode).toBe(401);
  expect((await login(email, PASSWORD)).statusCode).toBe(401);
  expect((await reset(link.json().token, "moto verde na serra")).statusCode).toBe(409);
  const blocked = await call("POST", `${url}/link`, { password: PASSWORD }, boss.cookie);
  expect(blocked.statusCode).toBe(409);

  expect((await change(true)).statusCode).toBe(204);
  expect((await login(email, PASSWORD)).statusCode).toBe(200);
  expect((await change(true, "ADMIN")).statusCode).toBe(204);
  const logs = await db.auditLog.findMany({
    where: { entityId: id },
    orderBy: { id: "asc" },
  });
  expect(logs.map(({ action }) => action)).toEqual([
    "passwordLink",
    "staffDisable",
    "staffEnable",
    "staffRole",
  ]);
});

test("mudar o papel vale na hora para quem já está dentro", async () => {
  const { id, cookie } = await createUser(db);
  expect((await call("GET", "/admin/audit", undefined, cookie)).statusCode).toBe(200);
  const change = { role: "ATTENDANT", isActive: true, expected: asAdmin, password: PASSWORD };
  expect((await call("PUT", `/admin/staff/${id}`, change)).statusCode).toBe(204);
  expect((await call("GET", "/admin/audit", undefined, cookie)).statusCode).toBe(403);
});

test("ninguém muda o próprio acesso nem alcança conta de cliente por aqui", async () => {
  const customer = await createUser(db, "CUSTOMER");
  const change = { role: "ATTENDANT", isActive: true, expected: asAdmin, password: PASSWORD };
  expect((await call("PUT", `/admin/staff/${admin.id}`, change)).statusCode).toBe(409);
  expect((await call("PUT", `/admin/staff/${customer.id}`, change)).statusCode).toBe(404);
  const link = await call("POST", `/admin/staff/${customer.id}/link`, { password: PASSWORD });
  expect(link.statusCode).toBe(404);
});

test("dois administradores que se tiram ao mesmo tempo: um sempre fica", async () => {
  const [first, second] = [await createUser(db), await createUser(db)];
  const remove = (id: string, cookie: string) =>
    call(
      "PUT",
      `/admin/staff/${id}`,
      { role: "ADMIN", isActive: false, expected: asAdmin, password: PASSWORD },
      cookie,
    );
  await Promise.all([remove(second.id, first.cookie), remove(first.id, second.cookie)]);
  const active = await db.user.count({
    where: { id: { in: [first.id, second.id] }, isActive: true },
  });
  expect(active).toBe(1);
});

test("conferir a senha certa várias vezes não bloqueia quem administra", async () => {
  const boss = await createUser(db);
  for (let i = 0; i < 7; i++) {
    const response = await call("POST", "/admin/staff", newStaff(), boss.cookie);
    expect(response.statusCode).toBe(201);
  }
});

test("tela desatualizada não devolve o acesso que outro administrador tirou", async () => {
  const { id } = await createUser(db, "ATTENDANT");
  await db.user.update({ where: { id }, data: { isActive: false } });
  const stale = { role: "ADMIN", isActive: true, expected: asAttendant, password: PASSWORD };
  expect((await call("PUT", `/admin/staff/${id}`, stale)).statusCode).toBe(409);
  expect(await db.user.findUnique({ where: { id } })).toMatchObject({
    role: "ATTENDANT",
    isActive: false,
  });
});

test("redefinir a senha por comando mantém o papel e cancela o link antigo", async () => {
  const { id, email } = await createUser(db, "ATTENDANT");
  const link = await call("POST", `/admin/staff/${id}/link`, { password: PASSWORD });
  await saveStaff(db, { email, name: "Atendente", password: "senha nova da equipe" });
  expect((await reset(link.json().token, "moto verde na serra")).statusCode).toBe(409);
  expect((await login(email, "senha nova da equipe")).json().role).toBe("ATTENDANT");
});
