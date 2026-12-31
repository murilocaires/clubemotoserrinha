import { BROKEN_WEB } from "./playwright.config.ts";
import { day, expect, expectNoSideScroll, test } from "./support.ts";

test("o catálogo mostra as motos e preços que vêm do banco", async ({ page, createModel }) => {
  const { model } = await createModel();
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/motos");
  const bike = page.getByRole("listitem").filter({ hasText: model.name });
  await expect(bike).toContainText("R$ 60,00");
  await expect(bike).toContainText("R$ 350,00");
  await expect(bike).toContainText("R$ 1.200,00");
  await expectNoSideScroll(page);
  expect(problems).toEqual([]);
});

test("com a api fora do ar, explica e oferece nova tentativa", async ({ page }) => {
  await page.goto(BROKEN_WEB);
  await expect(page.getByRole("alert").getByRole("heading")).toHaveText(/Não conseguimos carregar/);
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
});

test("endereço inexistente leva de volta às motos", async ({ page }) => {
  await page.goto("/nao-existe");
  await page.getByRole("link", { name: "Ver as motos" }).click();
  await expect(page).toHaveURL("/motos");
});

test("data que não existe na URL do catálogo é apontada no campo", async ({ page }) => {
  await page.goto(`/motos?retirada=2027-02-30&devolucao=${day(9)}`);
  await expect(page.getByRole("alert").filter({ hasText: /retirada/ })).toBeVisible();
  await expect(page.getByLabel("Devolução")).toHaveValue(day(9));
});

test("a busca da home leva as datas ao catálogo, à moto e ao total", async ({
  page,
  createModel,
}) => {
  const [free, busy] = [await createModel(), await createModel()];
  const [start, end] = [day(2), day(10)];
  await busy.occupy(start, end);

  await page.goto("/");
  await expectNoSideScroll(page);
  await page.getByLabel("Retirada").fill(start);
  await page.getByLabel("Devolução").fill(end);
  await page.getByRole("button", { name: "Buscar motos" }).click();

  const card = (name: string) => page.getByRole("article").filter({ hasText: name });
  await expect(card(free.model.name)).toContainText("Disponível");
  await expect(card(free.model.name)).toContainText("R$ 410,00");
  await expect(card(busy.model.name)).toContainText("Indisponível");
  await expectNoSideScroll(page);

  await card(free.model.name).getByRole("link").click();
  await expect(page.getByLabel("Retirada")).toHaveValue(start);
  await expect(page.getByLabel("Devolução")).toHaveValue(end);
});
