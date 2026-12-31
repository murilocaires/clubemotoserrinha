import { randomInt, randomUUID } from "node:crypto";
import { addDays, type RateCard, todayInBahia } from "@clube/contracts";
import { createDatabase, type Database } from "@clube/db";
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

export const test = base.extend<{ createModel: CreateModel }, { db: Database }>({
  db: [
    // biome-ignore lint/correctness/noEmptyPattern: o Playwright exige a desestruturação.
    async ({}, use) => {
      const db = createDatabase();
      await use(db);
      await db.$disconnect();
    },
    { scope: "worker" },
  ],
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
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}
