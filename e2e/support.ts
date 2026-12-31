import { execFile } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  addDays,
  BOOKING_CODE_ALPHABET,
  BOOKING_CODE_LENGTH,
  type RateCard,
  todayInBahia,
} from "@clube/contracts";
import { createDatabase, type Database, databaseUrl } from "@clube/db";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };

/** Tudo que depende da tela: se o texto ou a estrutura mudar, mude só aqui. */
export const screen = (page: Page) => ({
  start: page.getByLabel("Retirada"),
  end: page.getByLabel("Devolução"),
  name: page.getByLabel("Nome"),
  phone: page.getByLabel("WhatsApp"),
  submit: page.getByRole("button", { name: "Solicitar reserva" }),
  acceptPrice: (total: string) => page.getByRole("button", { name: `Aceitar ${total} e enviar` }),
  retry: page.getByRole("button", { name: "Tentar de novo" }),
  otherBikes: page.getByRole("link", { name: "Ver outras motos" }),
  newRequest: page.getByRole("button", { name: "Fazer outro pedido" }),
  bikeLink: (name: string) => page.getByRole("link", { name }),
  /** Preço e disponibilidade das datas escolhidas. */
  summary: page.locator("form [aria-live]"),
  alert: page.getByRole("alert").filter({ hasText: /\S/ }),
  confirmed: page.getByRole("heading", { name: "Pedido enviado" }),
  main: page.getByRole("main"),
});

export const text = {
  available: "Disponível para solicitar",
  unavailable: "Sem moto livre",
  unavailableOnSubmit: "não está mais livre",
  checkFailed: "Não conseguimos conferir as datas",
  submitFailed: "Não sabemos se o pedido chegou",
  priceChanged: "O preço mudou",
  notReserved: "A moto ainda não está reservada",
  startOutOfRange: /Escolha a retirada entre/,
  endBeforeStart: "A devolução precisa ser depois",
  endTooLate: "O limite é de 90 dias",
  nameRequired: "Digite seu nome.",
  phoneInvalid: "Digite o WhatsApp com DDD",
};

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

/** Data a tantos dias de hoje em Serrinha. Os testes partem do dia 2: a meia-noite não os quebra. */
export const day = (offset: number) => addDays(todayInBahia(), offset);

/** Telefone fictício e único, para não esbarrar no limite por WhatsApp. */
export const newPhone = () => `(75) 9${randomInt(1000, 10_000)}-${randomInt(1000, 10_000)}`;

const randomBookingCode = () =>
  Array.from({ length: BOOKING_CODE_LENGTH }, () =>
    BOOKING_CODE_ALPHABET.charAt(randomInt(BOOKING_CODE_ALPHABET.length)),
  ).join("");

/** Conta fictícia criada pelo mesmo comando que a loja vai usar. */
async function createAdmin(db: Database) {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = randomUUID();
  await promisify(execFile)("pnpm", ["admin:create", email, "Equipe de Teste"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: { ...process.env, ADMIN_PASSWORD: password },
  });
  return {
    email,
    password,
    async remove() {
      await db.auditLog.deleteMany({ where: { user: { email } } });
      await db.user.delete({ where: { email } });
    },
  };
}
/** Dados fictícios de cadastro. A conta nasce pela tela; aqui só é apagada no fim. */
const newCustomer = () => ({
  name: "Bia Fictícia",
  phone: newPhone(),
  email: `e2e-${randomUUID()}@example.com`,
  password: "moto verde 7",
});
type Customer = ReturnType<typeof newCustomer>;
type Admin = Awaited<ReturnType<typeof createAdmin>>;

const EXAMPLE_RATES: RateCard = { dailyCents: 6000, weeklyCents: 35_000, monthlyCents: 120_000 };

/** Moto só deste teste, com os preços de exemplo da spec. */
async function insertModel(db: Database, units: number, rates: Partial<RateCard>) {
  const id = randomUUID().slice(0, 8);
  const { bikes, ...model } = await db.bikeModel.create({
    data: {
      slug: `e2e-${id}`,
      name: `Moto E2E ${id}`,
      ...EXAMPLE_RATES,
      ...rates,
      bikes: { create: Array.from({ length: units }, (_, unit) => ({ plate: `E2E${id}${unit}` })) },
    },
    include: { bikes: true },
  });

  return {
    model,
    url: (start: string, end: string) => `/motos/${model.slug}?retirada=${start}&devolucao=${end}`,
    setDailyPrice: (dailyCents: number) =>
      db.bikeModel.update({ where: { id: model.id }, data: { dailyCents } }),
    /** Confirma uma reserva em cada unidade indicada (todas, se omitido), como a equipe fará. */
    occupy: (start: string, end: string, ...indexes: number[]) =>
      db.booking.createMany({
        data: bikes
          .filter((_, index) => !indexes.length || indexes.includes(index))
          .map((bike) => ({
            code: randomUUID(),
            idempotencyKey: randomUUID(),
            status: "CONFIRMED" as const,
            modelId: model.id,
            bikeId: bike.id,
            startDate: toDate(start),
            endDate: toDate(end),
            dailyCents: 6000,
            dailies: 90,
            weeks: 0,
            months: 0,
            totalCents: 540_000,
          })),
      }),
    /** Pedido pendente, como se tivesse vindo do site. */
    request: (start: string, end: string, createdAt = new Date()) =>
      db.booking.create({
        data: {
          code: randomBookingCode(),
          idempotencyKey: randomUUID(),
          modelId: model.id,
          startDate: toDate(start),
          endDate: toDate(end),
          customerName: "Pessoa de Teste",
          customerPhone: `+55759${randomInt(10_000_000, 100_000_000)}`,
          dailyCents: 6000,
          dailies: 5,
          weeks: 0,
          months: 0,
          totalCents: 30_000,
          createdAt,
        },
      }),
    requests: () => db.booking.findMany({ where: { modelId: model.id, status: "PENDING" } }),
    async remove() {
      await db.booking.deleteMany({ where: { modelId: model.id } });
      await db.bike.deleteMany({ where: { modelId: model.id } });
      await db.bikeModel.delete({ where: { id: model.id } });
    },
  };
}

type ExampleModel = Awaited<ReturnType<typeof insertModel>>;
type CreateModel = (options?: {
  units?: number;
  rates?: Partial<RateCard>;
}) => Promise<ExampleModel>;

export const test = base.extend<
  { createModel: CreateModel; newAdmin: Admin; customer: Customer },
  { db: Database; admin: Admin }
>({
  db: [
    // biome-ignore lint/correctness/noEmptyPattern: o Playwright exige a desestruturação.
    async ({}, use) => {
      const db = createDatabase(databaseUrl({ ...process.env, NODE_ENV: "test" }));
      await use(db);
      await db.$disconnect();
    },
    { scope: "worker" },
  ],
  /** Uma conta por processo: criar a senha é lento de propósito. */
  admin: [
    async ({ db }, use) => {
      const admin = await createAdmin(db);
      await use(admin);
      await admin.remove();
    },
    { scope: "worker" },
  ],
  /** Conta só deste teste, para mudar a senha sem atrapalhar os outros. */
  newAdmin: async ({ db }, use) => {
    const admin = await createAdmin(db);
    await use(admin);
    await admin.remove();
  },
  customer: async ({ db }, use) => {
    const customer = newCustomer();
    await use(customer);
    const where = { user: { email: customer.email } };
    await db.auditLog.deleteMany({ where });
    await db.user.deleteMany({ where: { email: customer.email } });
  },
  createModel: async ({ db }, use) => {
    const created: ExampleModel[] = [];
    await use(async ({ units = 1, rates = {} } = {}) => {
      const model = await insertModel(db, units, rates);
      created.push(model);
      return model;
    });
    for (const model of created) await model.remove();
  },
  /** Um IP por teste, para não esbarrar no limite por IP. */
  // biome-ignore lint/correctness/noEmptyPattern: o Playwright exige a desestruturação.
  extraHTTPHeaders: async ({}, use) => {
    await use({ "X-Forwarded-For": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  },
});

/** Abre a moto com datas livres. O botão só fica ativo com a página já interativa. */
export async function openAvailable(page: Page, url: string) {
  await page.goto(url);
  await expect(screen(page).submit).toBeEnabled();
}

export async function fillContact(page: Page, phone = newPhone()) {
  await screen(page).name.fill("Pessoa de Teste");
  await screen(page).phone.fill(phone);
}

/** Conta os envios que saem do navegador. */
export function countSubmissions(page: Page) {
  let total = 0;
  page.on("request", (request) => {
    if (request.method() === "POST") total += 1;
  });
  return () => total;
}

export async function expectNoSideScroll(page: Page) {
  // `innerWidth` cresce junto no celular emulado e esconderia o problema.
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
}
