import { expect, test } from "@playwright/test";
import { BROKEN_WEB } from "./playwright.config.ts";

test("a página inicial mostra as motos e preços que vêm do banco", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/");
  const bike = page.getByRole("listitem").filter({ hasText: "Moto Exemplo 160" });
  await expect(bike).toContainText("R$ 1.700,00");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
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
  await expect(page).toHaveURL("/");
});
