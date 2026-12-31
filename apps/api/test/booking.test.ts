import { randomUUID } from "node:crypto";
import {
  availabilitySchema,
  bikeModelSchema,
  bookingReceiptSchema,
  type CreateBookingInput,
  createBookingConflictSchema,
  errorSchema,
} from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { afterAll, describe, expect, test } from "vitest";
import { deleteExpiredPersonalData } from "../src/cleanup.ts";
import { TEST_DATABASE_URL } from "./database.ts";
import {
  bookingInput,
  bookingRow,
  createModel,
  NOW,
  randomIp,
  randomPhone,
  testApp,
} from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
const app = await testApp({ db });

afterAll(async () => {
  await app.close();
  await db.$disconnect();
});

const HOUR_MS = 3_600_000;
const after = (ms: number) => () => new Date(NOW.getTime() + ms);

const send = (
  payload: CreateBookingInput,
  { ip = randomIp(), via = app, from }: { ip?: string; via?: typeof app; from?: string } = {},
) =>
  via.inject({
    method: "POST",
    url: "/bookings",
    payload,
    headers: { "x-forwarded-for": ip },
    ...(from ? { remoteAddress: from } : {}),
  });

const check = (slug: string, startDate: string, endDate: string) =>
  app.inject({ url: `/bike-models/${slug}/availability`, query: { startDate, endDate } });

const occupy = (
  modelId: string,
  bikeId: string,
  startDate = "2027-03-10",
  endDate = "2027-03-15",
) =>
  db.booking.create({
    data: {
      ...bookingRow(modelId),
      bikeId,
      status: "CONFIRMED",
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    },
  });

describe("moto", () => {
  test("mostra a moto, com pacote ausente nulo e sem campo interno", async () => {
    const { slug, name } = await createModel(db, { dailyOnly: true });
    const response = await app.inject(`/bike-models/${slug}`);
    expect(response.statusCode).toBe(200);
    const card = { category: null, tagline: null, imageUrl: null };
    const expected = {
      slug,
      name,
      ...card,
      dailyCents: 6000,
      weeklyCents: null,
      monthlyCents: null,
    };
    expect(response.json()).toEqual(bikeModelSchema.parse(expected));
  });

  test("CA-13 moto inexistente ou inativa responde 404 na página, nas datas e no pedido", async () => {
    const hidden = await Promise.all([
      createModel(db, { isActive: false }),
      createModel(db, { units: ["INACTIVE"] }),
    ]);
    for (const slug of [...hidden.map((model) => model.slug), "nao-existe"]) {
      for (const response of [
        await app.inject(`/bike-models/${slug}`),
        await check(slug, "2027-03-10", "2027-03-15"),
        await send(bookingInput(slug)),
      ]) {
        expect(response.statusCode).toBe(404);
        expect(errorSchema.parse(response.json()).message).toBe("Moto não encontrada.");
      }
    }
  });

  test("slug fora do formato responde 400", async () => {
    expect((await app.inject("/bike-models/Moto_X")).statusCode).toBe(400);
  });
});

describe("CA-3 datas, às 22h30 de 10/03 em Serrinha", () => {
  test.each([
    ["2027-03-09", "2027-03-12", "startDate"],
    ["2027-05-10", "2027-05-12", "startDate"],
    ["2027-03-10", "2027-03-10", "endDate"],
    ["2027-03-10", "2027-06-09", "endDate"],
    ["2027-02-30", "2027-03-12", "startDate"],
  ])(
    "recusa de %s a %s apontando %s, na consulta e no pedido",
    async (startDate, endDate, field) => {
      const { slug } = await createModel(db);
      for (const response of [
        await check(slug, startDate, endDate),
        await send(bookingInput(slug, { startDate, endDate })),
      ]) {
        expect(response.statusCode).toBe(400);
        const error = errorSchema.parse(response.json());
        expect(error.code).toBe("INVALID_INPUT");
        expect(Object.keys(error.fields ?? {})).toEqual([field]);
      }
      expect(await db.booking.count({ where: { model: { slug } } })).toBe(0);
    },
  );

  test.each([
    ["2027-03-10", "2027-03-11"],
    ["2027-05-09", "2027-08-07"],
  ])("aceita os limites, de %s a %s", async (startDate, endDate) => {
    const { slug } = await createModel(db);
    expect((await check(slug, startDate, endDate)).json()).toEqual({ available: true });
  });
});

test("CA-4 com 2 unidades, só fica indisponível quando as duas estão ocupadas", async () => {
  const { id, slug, bikes } = await createModel(db, { units: ["AVAILABLE", "AVAILABLE"] });
  const [first, second] = bikes;
  if (!first || !second) throw new Error("faltam unidades");
  const available = async (startDate: string, endDate: string) =>
    availabilitySchema.parse((await check(slug, startDate, endDate)).json()).available;

  await occupy(id, first.id);
  expect(await available("2027-03-10", "2027-03-15")).toBe(true);
  await occupy(id, second.id);
  expect(await available("2027-03-12", "2027-03-16")).toBe(false);
  expect(await available("2027-03-15", "2027-03-18")).toBe(true);
});

test("RP-11 uma mesma unidade precisa estar livre no período inteiro", async () => {
  const { id, slug, bikes } = await createModel(db, { units: ["AVAILABLE", "AVAILABLE"] });
  const [first, second] = bikes;
  if (!first || !second) throw new Error("faltam unidades");
  await occupy(id, first.id, "2027-03-10", "2027-03-15");
  await occupy(id, second.id, "2027-03-15", "2027-03-20");
  expect((await check(slug, "2027-03-12", "2027-03-18")).json()).toEqual({ available: false });
  expect((await check(slug, "2027-03-15", "2027-03-20")).json()).toEqual({ available: true });
});

test("RP-11 unidade em manutenção ou inativa não conta para data nenhuma", async () => {
  const { slug } = await createModel(db, { units: ["MAINTENANCE", "INACTIVE"] });
  expect((await check(slug, "2027-04-10", "2027-04-15")).json()).toEqual({ available: false });
});

describe("pedido", () => {
  test("CA-5 registra com a cópia do preço e responde sem nome nem telefone", async () => {
    const { slug, name } = await createModel(db);
    const input = bookingInput(slug, { endDate: "2027-03-18", expectedTotalCents: 41000 });
    const response = await send({ ...input, name: "  Pessoa Fictícia " });
    expect(response.statusCode).toBe(201);
    const receipt = bookingReceiptSchema.parse(response.json());
    expect(response.json()).toEqual({
      code: receipt.code,
      bikeModel: { slug, name },
      startDate: "2027-03-10",
      endDate: "2027-03-18",
      totalCents: 41000,
      inAccount: false,
    });
    const saved = await db.booking.findUniqueOrThrow({ where: { code: receipt.code } });
    expect(saved).toMatchObject({
      status: "PENDING",
      bikeId: null,
      startDate: new Date("2027-03-10T00:00:00Z"),
      endDate: new Date("2027-03-18T00:00:00Z"),
      customerName: "Pessoa Fictícia",
      customerPhone: input.phone,
      dailyCents: 6000,
      weeklyCents: 35000,
      monthlyCents: 120000,
      dailies: 1,
      weeks: 1,
      months: 0,
      createdAt: NOW,
    });
  });

  test("CA-7 aponta nome e telefone inválidos", async () => {
    const { slug } = await createModel(db);
    const response = await send(bookingInput(slug, { name: " ", phone: "123" }));
    expect(response.statusCode).toBe(400);
    expect(errorSchema.parse(response.json()).fields).toEqual({
      name: "Digite seu nome.",
      phone: expect.stringContaining("com DDD"),
    });
  });

  test("recusa corpo ausente, quebrado ou que não seja JSON", async () => {
    const headers = (type: string) => ({ "content-type": type });
    const post = (type: string, payload: string) =>
      app.inject({ method: "POST", url: "/bookings", headers: headers(type), payload });
    expect((await app.inject({ method: "POST", url: "/bookings" })).statusCode).toBe(400);
    expect((await post("application/json", "{quebrado")).statusCode).toBe(400);
    expect((await post("text/plain", "{}")).statusCode).toBe(400);
    expect((await post("application/x-www-form-urlencoded", "a=1")).statusCode).toBe(415);
  });

  test("CA-8 moto que ficou indisponível responde 409 e nada é registrado", async () => {
    const { id, slug, bikes } = await createModel(db);
    await occupy(id, bikes[0]?.id ?? "");
    const response = await send(bookingInput(slug));
    expect(response.statusCode).toBe(409);
    expect(createBookingConflictSchema.parse(response.json()).code).toBe("BIKE_UNAVAILABLE");
    expect(await db.booking.count({ where: { modelId: id } })).toBe(1);
  });

  test("CA-8 preço que mudou responde 409 com os valores novos e nada é registrado", async () => {
    const { id, slug } = await createModel(db);
    await db.bikeModel.update({ where: { id }, data: { dailyCents: 6500 } });
    const response = await send(bookingInput(slug));
    expect(response.statusCode).toBe(409);
    expect(createBookingConflictSchema.parse(response.json())).toMatchObject({
      code: "PRICE_CHANGED",
      rates: { dailyCents: 6500, weeklyCents: 35000, monthlyCents: 120000 },
    });
    expect(await db.booking.count({ where: { modelId: id } })).toBe(0);
    expect((await send(bookingInput(slug, { expectedTotalCents: 32500 }))).statusCode).toBe(201);
  });

  test("CA-9 dois pedidos simultâneos da mesma moto são registrados com códigos diferentes", async () => {
    const { slug } = await createModel(db);
    const responses = await Promise.all([send(bookingInput(slug)), send(bookingInput(slug))]);
    expect(responses.map((response) => response.statusCode)).toEqual([201, 201]);
    expect(new Set(responses.map((response) => response.json().code)).size).toBe(2);
  });
});

describe("CA-11 repetição", () => {
  test("envios simultâneos com a mesma chave criam um só pedido e recebem o mesmo recibo", async () => {
    const { id, slug } = await createModel(db);
    const input = bookingInput(slug);
    const responses = await Promise.all(Array.from({ length: 5 }, () => send(input)));
    expect(responses.map((response) => response.statusCode)).toEqual([201, 201, 201, 201, 201]);
    expect(new Set(responses.map((response) => response.body)).size).toBe(1);
    expect(await db.booking.count({ where: { modelId: id } })).toBe(1);
  });

  test("devolve o mesmo pedido com a moto já ocupada, inativa e o dia já passado", async () => {
    const { id, slug, bikes } = await createModel(db);
    const input = bookingInput(slug);
    const first = await send(input);
    await occupy(id, bikes[0]?.id ?? "");
    await db.bikeModel.update({ where: { id }, data: { isActive: false, dailyCents: 9900 } });
    const later = await testApp({ db, now: after(48 * HOUR_MS) });
    const again = await send(input, { via: later });
    expect([again.statusCode, again.body]).toEqual([201, first.body]);
  });

  test("a mesma chave com outro dado é recusada sem revelar o pedido anterior", async () => {
    const { slug } = await createModel(db);
    const { slug: otherSlug } = await createModel(db);
    const input = bookingInput(slug);
    const { code } = (await send(input)).json();
    const changes: Partial<CreateBookingInput>[] = [
      { name: "Outra Pessoa" },
      { phone: randomPhone() },
      { startDate: "2027-03-11" },
      { endDate: "2027-03-16" },
      { expectedTotalCents: 1 },
      { bikeModelSlug: otherSlug },
    ];
    for (const change of changes) {
      const response = await send({ ...input, ...change });
      expect(response.statusCode).toBe(409);
      const conflict = createBookingConflictSchema.parse(response.json());
      expect(conflict.code).toBe("IDEMPOTENCY_KEY_REUSED");
      for (const secret of [code, input.name, input.phone]) {
        expect(response.body).not.toContain(secret);
      }
    }
  });

  test("a mesma chave ao mesmo tempo por telefones diferentes registra um só", async () => {
    const { id, slug } = await createModel(db);
    const input = bookingInput(slug);
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => send({ ...input, phone: randomPhone() })),
    );
    const statuses = responses.map((response) => response.statusCode).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    expect(await db.booking.count({ where: { modelId: id } })).toBe(1);
  });
});

describe("CA-12 limites", () => {
  test("de 8 envios simultâneos do mesmo WhatsApp, só 5 entram", async () => {
    const { slug } = await createModel(db);
    const phone = randomPhone();
    const inputs = Array.from({ length: 8 }, () => bookingInput(slug, { phone }));
    const responses = await Promise.all(inputs.map((input) => send(input)));
    const accepted = inputs.filter((_, index) => responses[index]?.statusCode === 201);
    const refused = responses.filter((response) => response.statusCode === 429);
    expect([accepted.length, refused.length]).toEqual([5, 3]);
    for (const response of refused) {
      // Libera às 22h30 de 11/03; a mensagem arredonda para as 23h.
      expect(response.headers["retry-after"]).toBe(`${24.5 * 3600}`);
      const error = errorSchema.parse(response.json());
      expect(error.code).toBe("RATE_LIMITED");
      expect(error.message).toContain("11/03/2027, a partir de 23h");
      expect(response.body).not.toContain(phone);
    }

    const [resend] = accepted;
    if (!resend) throw new Error("nenhum pedido aceito");
    expect((await send(resend)).statusCode, "reenvio não conta").toBe(201);

    const nextDay = await testApp({ db, now: after(24 * HOUR_MS) });
    const late = bookingInput(slug, {
      phone,
      startDate: "2027-03-12",
      endDate: "2027-03-17",
    });
    expect((await send(late, { via: nextDay })).statusCode).toBe(201);
  });

  test("o 61º pedido do mesmo IP é recusado, e IPv6 conta pelo /64", async () => {
    const { id, slug } = await createModel(db);
    const prefix = `2001:db8:${randomUUID().slice(0, 4)}:${randomUUID().slice(0, 4)}`;
    const first = await send(bookingInput(slug), { ip: `${prefix}::1` });
    const { ipHash } = await db.booking.findUniqueOrThrow({
      where: { code: first.json().code },
    });
    await db.booking.createMany({
      data: Array.from({ length: 58 }, () => ({ ...bookingRow(id), ipHash, createdAt: NOW })),
    });
    // Dois disputam a última vaga.
    const last = await Promise.all([
      send(bookingInput(slug), { ip: `${prefix}::2` }),
      send(bookingInput(slug), { ip: `${prefix}:aaaa::3` }),
    ]);
    expect(last.map((response) => response.statusCode).sort()).toEqual([201, 429]);
    expect((await send(bookingInput(slug))).statusCode, "outro IP segue livre").toBe(201);
  });

  test("conexão de fora das redes confiáveis não forja o IP", async () => {
    const { slug } = await createModel(db);
    const from = `198.51.100.${1 + (Date.now() % 250)}`;
    const codes: string[] = [];
    for (const ip of ["203.0.113.1", "203.0.113.2"]) {
      codes.push((await send(bookingInput(slug), { ip, from })).json().code);
    }
    // Direto da borda confiável, o mesmo endereço dá o mesmo resumo.
    codes.push((await send(bookingInput(slug), { ip: from })).json().code);
    const rows = await db.booking.findMany({
      where: { code: { in: codes } },
      select: { ipHash: true },
    });
    expect(rows).toHaveLength(3);
    expect(new Set(rows.map((row) => row.ipHash)).size).toBe(1);
  });
});

test("CA-13 não existe rota para ler pedido", async () => {
  const { slug } = await createModel(db);
  const { code } = (await send(bookingInput(slug))).json();
  for (const url of [`/bookings/${code}`, "/bookings", `/bookings?code=${code}`]) {
    expect((await app.inject(url)).statusCode).toBe(404);
  }
});

test("RP-14 a limpeza apaga IP após 24 h e contato de quem não alugou após 90 dias", async () => {
  // Bem antes de NOW, para não tocar nos dados dos outros testes.
  const now = new Date("2020-06-30T12:00:00Z");
  const { id, bikes } = await createModel(db);
  const bikeId = bikes[0]?.id ?? "";
  const create = (startDate: string, createdAt: string, extra = {}) =>
    db.booking.create({
      data: {
        ...bookingRow(id),
        startDate: new Date(`${startDate}T00:00:00Z`),
        endDate: new Date(Date.parse(startDate) + 5 * 24 * HOUR_MS),
        createdAt: new Date(createdAt),
        ipHash: "resumo",
        ...extra,
      },
    });
  const old = "2020-03-01T12:00:00Z";
  // Em 30/06, 90 dias atrás é 01/04.
  const expired = await create("2020-03-31", old);
  const declined = await create("2020-03-31", old, { status: "DECLINED" });
  const lastDay = await create("2020-04-01", old);
  const rented = await create("2020-03-31", old, { status: "COMPLETED", bikeId });
  const recent = await create("2020-07-01", "2020-06-29T12:00:00Z");

  await deleteExpiredPersonalData(db, now);
  await deleteExpiredPersonalData(db, now);

  const state = async (booking: { id: string }) => {
    const row = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    return { contact: Boolean(row.customerName || row.customerPhone), ip: row.ipHash !== null };
  };
  expect(await state(expired)).toEqual({ contact: false, ip: false });
  expect(await state(declined)).toEqual({ contact: false, ip: false });
  expect(await state(lastDay)).toEqual({ contact: true, ip: false });
  expect(await state(rented)).toEqual({ contact: true, ip: false });
  expect(await state(recent)).toEqual({ contact: true, ip: true });
});

test("o log não guarda nome, telefone nem IP, nem quando o banco recusa o registro", async () => {
  const lines: string[] = [];
  const logged = await testApp({
    db,
    log: { level: "trace", stream: { write: (line) => lines.push(line) } },
  });
  const { id, slug, bikes } = await createModel(db);
  const secret = { name: `Fulana ${randomUUID()}`, phone: randomPhone() };
  const ip = randomIp();
  const row = { ...bookingRow(id), customerName: secret.name, customerPhone: secret.phone };
  const occupied = { ...row, bikeId: bikes[0]?.id ?? "", status: "CONFIRMED" as const };
  await db.booking.create({ data: occupied });
  const fresh = () => ({ ...row, code: randomUUID(), idempotencyKey: randomUUID() });
  const violations = {
    "/sobreposicao": { ...fresh(), bikeId: occupied.bikeId, status: occupied.status },
    "/sem-unidade": { ...fresh(), status: occupied.status },
    "/conta-errada": { ...fresh(), totalCents: 1 },
    "/outro-modelo": { ...fresh(), bikeId: randomUUID() },
    "/chave-repetida": occupied,
  };
  for (const [url, data] of Object.entries(violations)) {
    logged.get(url, { config: { access: "public" } }, () =>
      db.$transaction((tx) => tx.booking.create({ data })),
    );
  }
  for (const url of Object.keys(violations)) {
    expect((await logged.inject(url)).statusCode).toBe(500);
  }

  const free = await createModel(db);
  const input = bookingInput(free.slug, secret);
  expect((await send(input, { via: logged, ip })).statusCode).toBe(201);
  expect((await send({ ...input, name: `${secret.name} b` }, { via: logged, ip })).statusCode).toBe(
    409,
  );
  expect((await send(bookingInput(slug, secret), { via: logged, ip })).statusCode).toBe(409);
  await logged.inject({
    method: "POST",
    url: `/bookings?phone=${encodeURIComponent(secret.phone)}`,
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    payload: `{"name":"${secret.name}","phone":"${secret.phone}`,
  });

  const output = lines.join("");
  for (const value of [secret.name, secret.phone, secret.phone.slice(3), ip]) {
    expect(output).not.toContain(value);
  }
  // A causa continua localizável.
  for (const databaseCode of ["23P01", "23514"]) expect(output).toContain(databaseCode);
  expect(output).toContain("P2002");
  expect(output).toContain("P2003");
});

test("o catálogo com datas diz quais motos estão livres, de uma vez", async () => {
  const [free, busy] = await Promise.all([createModel(db), createModel(db)]);
  await db.booking.create({
    data: { ...bookingRow(busy.id), bikeId: busy.bikes[0]?.id ?? null, status: "CONFIRMED" },
  });
  const read = async (query: string) => {
    const found = new Map<string, boolean | null>();
    for (let page = 1; ; page++) {
      const response = await app.inject(`/bike-models?pageSize=50&page=${page}${query}`);
      const { items } = response.json();
      if (items.length === 0) return found;
      for (const { slug, available } of items) found.set(slug, available);
    }
  };
  const dated = await read("&startDate=2027-03-12&endDate=2027-03-14");
  expect([dated.get(free.slug), dated.get(busy.slug)]).toEqual([true, false]);
  expect((await read("")).get(free.slug)).toBeNull();
  for (const query of ["startDate=2027-03-12", "startDate=2027-03-12&endDate=2027-03-12"]) {
    expect((await app.inject(`/bike-models?${query}`)).statusCode).toBe(400);
  }
});
