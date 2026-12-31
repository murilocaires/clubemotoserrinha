import { randomUUID } from "node:crypto";
import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { deleteExpiredPersonalData } from "../src/cleanup.ts";
import { MAX_ATTEMPTS, MAX_ATTEMPTS_PER_IP } from "../src/modules/auth/service.ts";
import { disableStaff, saveStaff } from "../src/modules/auth/staff.ts";
import { TEST_DATABASE_URL } from "./database.ts";
import { createUser, NOW, PASSWORD, randomIp, testApp } from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
let clock = NOW;
const app = await testApp({ db, now: () => clock });
afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const login = (email: string, password: string, ip = randomIp()) =>
  app.inject({
    method: "POST",
    url: "/auth/login",
    headers: { "x-forwarded-for": ip },
    payload: { email, password },
  });
const me = (cookie?: string) => app.inject({ url: "/auth/me", headers: cookie ? { cookie } : {} });
const cookieOf = (response: { headers: Record<string, unknown> }) =>
  String(response.headers["set-cookie"]);

test("entra com dados certos, recebe cookie protegido e a senha não volta na resposta", async () => {
  const { email } = await createUser(db);
  const response = await login(` ${email.toUpperCase()} `, PASSWORD);
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ name: "Equipe de teste", email, role: "ADMIN" });
  const cookie = cookieOf(response);
  for (const part of ["HttpOnly", "SameSite=Lax", "Secure", "Path=/"])
    expect(cookie).toContain(part);
  expect((await me(cookie.split(";")[0])).json()).toMatchObject({ email });
});

test("o banco guarda só o resumo do token", async () => {
  const user = await createUser(db);
  const [session] = await db.session.findMany({ where: { userId: user.id } });
  expect(session?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  expect(user.cookie).not.toContain(session?.tokenHash);
});

test("senha errada, conta inexistente e conta desativada recebem a mesma resposta", async () => {
  const [active, disabled] = [await createUser(db), await createUser(db)];
  await db.user.update({ where: { id: disabled.id }, data: { isActive: false } });
  const responses = await Promise.all([
    login(active.email, "errada"),
    login("ninguem@example.com", PASSWORD),
    login(disabled.email, PASSWORD),
  ]);
  for (const response of responses) {
    expect(response.statusCode).toBe(401);
    expect(response.json().message).toBe("E-mail ou senha incorretos.");
    expect(response.headers["set-cookie"]).toBeUndefined();
  }
  expect((await me(disabled.cookie)).statusCode).toBe(401);
});

test("depois do limite nem a senha certa entra, mesmo com tentativas simultâneas", async () => {
  const { email } = await createUser(db);
  const ip = randomIp();
  const wrong = await Promise.all(
    Array.from({ length: MAX_ATTEMPTS + 3 }, () => login(email, "errada", ip)),
  );
  expect(wrong.filter(({ statusCode }) => statusCode === 401)).toHaveLength(MAX_ATTEMPTS);
  const blocked = await login(email, PASSWORD, ip);
  expect(blocked.statusCode).toBe(429);
  expect(blocked.headers["retry-after"]).toBe("900");
  clock = new Date(NOW.getTime() + 15 * 60_000);
  const later = await login(email, PASSWORD, ip);
  clock = NOW;
  expect(later.statusCode).toBe(200);
  // Quem erra de outro lugar não tranca a dona da conta.
  expect((await login(email, PASSWORD)).statusCode).toBe(200);
});

test("o limite por IP vale somando e-mails diferentes", async () => {
  const ip = randomIp();
  const responses = await Promise.all(
    Array.from({ length: MAX_ATTEMPTS_PER_IP + 1 }, (_, i) => login(`${i}@example.com`, "x", ip)),
  );
  expect(responses.filter(({ statusCode }) => statusCode === 429)).toHaveLength(1);
});

test("sair invalida a sessão antiga e apaga o cookie", async () => {
  const { cookie } = await createUser(db);
  const response = await app.inject({ method: "POST", url: "/auth/logout", headers: { cookie } });
  expect(response.statusCode).toBe(204);
  expect(cookieOf(response)).toContain("Max-Age=0");
  expect((await me(cookie)).statusCode).toBe(401);
});

test("a sessão vence em 7 dias e a limpeza a remove", async () => {
  const user = await createUser(db);
  const week = 7 * 24 * 3600_000;
  clock = new Date(NOW.getTime() + week - 1000);
  expect((await me(user.cookie)).statusCode).toBe(200);
  clock = new Date(NOW.getTime() + week);
  expect((await me(user.cookie)).statusCode).toBe(401);
  clock = NOW;
});

test("a limpeza apaga sessões vencidas e tentativas de mais de 24 h", async () => {
  // Datas próprias, bem antes de NOW, para não alcançar o que outros testes criam.
  const old = new Date("2020-01-01T00:00:00Z");
  const { id: userId } = await createUser(db);
  await db.session.create({ data: { tokenHash: `velha-${userId}`, userId, expiresAt: old } });
  await db.loginAttempt.create({ data: { emailHash: userId, ipHash: userId, createdAt: old } });
  await deleteExpiredPersonalData(db, new Date("2020-01-02T00:00:01Z"));
  expect(await db.session.count({ where: { tokenHash: `velha-${userId}` } })).toBe(0);
  expect(await db.loginAttempt.count({ where: { emailHash: userId } })).toBe(0);
});

test("login que estava em curso não sobrevive à redefinição da senha", async () => {
  const { id, email } = await createUser(db);
  let pending: ReturnType<typeof login> | undefined;
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { passwordHash: "outra" } });
    pending = login(email, PASSWORD);
    pending.then(() => {});
    // Tempo para conferir a senha antiga, ainda válida fora desta transação, e parar na trava.
    await new Promise((resolve) => setTimeout(resolve, 500));
    await tx.session.deleteMany({ where: { userId: id } });
  });
  expect((await pending)?.statusCode).toBe(401);
  expect(await db.session.count({ where: { userId: id } })).toBe(0);
});

test("entrar zera as tentativas erradas daquele e-mail", async () => {
  const { email } = await createUser(db);
  const ip = randomIp();
  for (let round = 0; round < 2; round++) {
    for (let i = 1; i < MAX_ATTEMPTS; i++) await login(email, "errada", ip);
    expect((await login(email, PASSWORD, ip)).statusCode).toBe(200);
  }
});

test("comando da equipe cria, redefine e retira o acesso, com registro", async () => {
  const email = `${randomUUID()}@example.com`;
  const person = { email, name: "Pessoa da equipe", password: PASSWORD };
  expect(await saveStaff(db, person)).toBe("created");
  const entered = await login(email, PASSWORD);
  const cookie = cookieOf(entered).split(";")[0];
  expect((await me(cookie)).statusCode).toBe(200);
  expect(await disableStaff(db, email)).toBe(true);
  expect((await me(cookie)).statusCode).toBe(401);
  expect((await login(email, PASSWORD)).statusCode).toBe(401);
  expect(await disableStaff(db, email)).toBe(false);
  expect(await saveStaff(db, person)).toBe("reset");
  expect((await login(email, PASSWORD)).statusCode).toBe(200);
  const customer = await createUser(db, "CUSTOMER");
  expect(await saveStaff(db, { ...person, email: customer.email })).toBeNull();
  expect(await disableStaff(db, customer.email)).toBe(false);
  const logs = await db.auditLog.findMany({
    where: { user: { email } },
    orderBy: { createdAt: "asc" },
  });
  expect(logs.map(({ action }) => action)).toEqual(["staffSave", "staffDisable", "staffSave"]);
});
