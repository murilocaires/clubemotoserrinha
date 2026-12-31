import type { Page } from "@playwright/test";
import { day, expect, fillContact, newPhone, screen, test } from "./support.ts";

/** Segura o JavaScript da página, como em internet lenta. Devolve como liberar. */
async function holdScripts(page: Page) {
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route("**/_next/static/**/*.js", async (route) => {
    await promise;
    await route.continue();
  });
  return resolve;
}

test("enviar antes de a página ficar interativa não põe nome e WhatsApp no endereço", async ({
  page,
  createModel,
}) => {
  const { model } = await createModel();
  const release = await holdScripts(page);
  await page.goto(`/motos/${model.slug}`, { waitUntil: "commit" });
  await expect(screen(page).name).toBeVisible();

  // O que o navegador faria sozinho com este toque, sem depender de esperar uma navegação.
  const address = await screen(page).submit.evaluate((button: HTMLButtonElement) => {
    let target = "";
    const { form } = button;
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = [...new FormData(form).keys()];
      if (form.method === "get") target = fields.join("&");
    });
    button.click();
    return target;
  });
  release();
  expect(address).toBe("");
});

test("CA-7: o que foi digitado antes de a página ficar interativa vale no envio", async ({
  page,
  createModel,
}) => {
  const { url, requests } = await createModel();
  const ui = screen(page);
  const phone = newPhone();
  const release = await holdScripts(page);
  await page.goto(url(day(2), day(7)), { waitUntil: "commit" });
  await expect(ui.name).toBeVisible();

  // Se a página impedir a digitação até ficar pronta, também não se perde nada.
  const canType = await ui.name.isEditable();
  if (canType) await fillContact(page, phone);
  release();
  await expect(ui.submit).toBeEnabled();
  if (!canType) await fillContact(page, phone);
  await expect(ui.phone).toHaveValue(phone);
  await ui.submit.click();
  await expect(ui.confirmed).toBeVisible();
  expect(await requests()).toHaveLength(1);
});
