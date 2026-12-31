import { formatCalendarDate } from "@clube/contracts";
import type { Locator, Page } from "@playwright/test";
import {
  countSubmissions,
  day,
  expect,
  expectNoSideScroll,
  fillContact,
  newPhone,
  openAvailable,
  screen,
  test,
  text,
} from "./support.ts";

/** Anda com Tab até o alvo, como quem não usa mouse. */
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let step = 0; step < 100; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("O teclado não alcança o elemento.");
}

test("CA-1, 5, 6 e 15: só com teclado, vai do catálogo à confirmação e recarrega", async ({
  page,
  createModel,
}) => {
  const { model, requests } = await createModel();
  const ui = screen(page);
  const [start, end, phone] = [day(2), day(10), newPhone()];

  // A busca antecipada dos links visíveis só acontece com a página já interativa.
  const interactive = page.waitForRequest((request) => request.url().includes("_rsc="));
  await page.goto("/motos");
  await interactive;
  await tabTo(page, ui.bikeLink(model.name));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/motos/${model.slug}`);

  // `fill` escreve no campo focado sem mouse; digitar dependeria da ordem de dia e mês do navegador.
  await tabTo(page, ui.start);
  await ui.start.fill(start);
  await tabTo(page, ui.end);
  await ui.end.fill(end);
  await expect(ui.summary).toContainText(text.available);
  await tabTo(page, ui.name);
  await page.keyboard.type("Pessoa de Teste");
  await tabTo(page, ui.phone);
  await page.keyboard.type(phone);
  await expectNoSideScroll(page);
  await tabTo(page, ui.submit);
  await page.keyboard.press("Enter");

  await expect(ui.confirmed).toBeFocused();
  await expectNoSideScroll(page);
  const [booking, ...others] = await requests();
  if (!booking) throw new Error("O pedido não foi registrado.");
  expect(others).toEqual([]);
  const receipt = [
    booking.code,
    model.name,
    formatCalendarDate(start),
    formatCalendarDate(end),
    "R$ 410,00",
  ];
  for (const item of [...receipt, phone, text.notReserved])
    await expect(ui.main).toContainText(item);

  await page.reload();
  await expect(ui.confirmed).toBeVisible();
  for (const item of receipt) await expect(ui.main).toContainText(item);

  await tabTo(page, ui.newRequest);
  await page.keyboard.press("Enter");
  await expect(ui.start).toBeFocused();
  await expect(ui.start).toHaveValue("");
});

test("CA-2: mostra dias, composição e total, inclusive de moto só com diária", async ({
  page,
  createModel,
}) => {
  const complete = await createModel();
  const dailyOnly = await createModel({ rates: { weeklyCents: null, monthlyCents: null } });
  const ui = screen(page);

  await openAvailable(page, complete.url(day(2), day(3)));
  for (const [days, composition, total] of [
    [5, "5 diárias", "R$ 300,00"],
    [6, "1 semana", "R$ 350,00"],
    [8, "1 semana + 1 diária", "R$ 410,00"],
    [24, "1 mês", "R$ 1.200,00"],
  ] as const) {
    await ui.end.fill(day(2 + days));
    await expect(ui.summary).toContainText(`${days} dias`);
    await expect(ui.summary).toContainText(composition);
    await expect(ui.summary).toContainText(total);
  }

  await openAvailable(page, dailyOnly.url(day(2), day(10)));
  await expect(ui.summary).toContainText("8 diárias");
  await expect(ui.summary).toContainText("R$ 480,00");
});

test("CA-3 e 7: aponta datas e contato inválidos, guarda o digitado e não envia", async ({
  page,
  createModel,
}) => {
  const { url } = await createModel();
  const ui = screen(page);
  const submissions = countSubmissions(page);

  await openAvailable(page, url(day(2), day(4)));
  await ui.phone.fill("75 3261-0000");
  await ui.phone.blur();
  await ui.submit.click();
  await expect(page.getByText(text.nameRequired)).toBeVisible();
  await expect(page.getByText(text.phoneInvalid)).toBeVisible();
  await expect(ui.name).toBeFocused();
  await expect(ui.phone).toHaveValue("75 3261-0000");

  await fillContact(page);
  for (const [start, end, message] of [
    [day(-2), day(1), text.startOutOfRange],
    [day(62), day(64), text.startOutOfRange],
    [day(2), day(2), text.endBeforeStart],
    [day(2), day(93), text.endTooLate],
  ] as const) {
    await ui.start.fill(start);
    await ui.end.fill(end);
    await expect(page.getByText(message)).toBeVisible();
    await ui.submit.click();
  }
  await expect(ui.name).toHaveValue("Pessoa de Teste");
  expect(submissions()).toBe(0);
});

test("CA-7: o erro que surge ao sair do campo não engole o toque em enviar", async ({
  page,
  createModel,
}) => {
  const { url } = await createModel();
  const ui = screen(page);
  await openAvailable(page, url(day(2), day(4)));
  await ui.phone.fill("75 3261-0000");
  // Perto da borda de cima: se o erro empurrar o botão durante o toque, ele se perde.
  await ui.submit.click({ position: { x: 20, y: 4 } });
  await expect(page.getByText(text.nameRequired)).toBeVisible();
});

test("CA-4: só fica indisponível com todas as unidades ocupadas e aceita troca de datas", async ({
  page,
  createModel,
}) => {
  const { url, occupy } = await createModel({ units: 2 });
  const ui = screen(page);
  await occupy(day(2), day(7), 0);
  await openAvailable(page, url(day(4), day(8)));
  await expect(ui.summary).toContainText(text.available);

  await occupy(day(2), day(7), 1);
  await page.reload();
  await expect(ui.summary).toContainText(text.unavailable);
  await expect(ui.submit).toBeDisabled();
  await expect(ui.otherBikes).toBeVisible();

  await ui.start.fill(day(7));
  await ui.end.fill(day(10));
  await expect(ui.summary).toContainText(text.available);
  await expect(ui.submit).toBeEnabled();
});

test("sem moto livre, volta ao catálogo com as mesmas datas", async ({ page, createModel }) => {
  const { url, occupy } = await createModel();
  await occupy(day(2), day(7));
  await page.goto(url(day(2), day(7)));
  await screen(page).otherBikes.click();
  await expect(page).toHaveURL(`/motos?retirada=${day(2)}&devolucao=${day(7)}`);
  await expect(screen(page).start).toHaveValue(day(2));
  await expect(screen(page).end).toHaveValue(day(7));
});

test("CA-8: preço que mudou só é registrado depois do aceite", async ({ page, createModel }) => {
  const { url, setDailyPrice, requests } = await createModel();
  const ui = screen(page);
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page);
  await expect(ui.summary).toContainText("R$ 300,00");

  await setDailyPrice(6500);
  await ui.submit.click();
  await expect(ui.alert).toContainText(text.priceChanged);
  await expect(ui.summary).toContainText("R$ 325,00");
  expect(await requests()).toEqual([]);

  await ui.acceptPrice("R$ 325,00").click();
  await expect(ui.confirmed).toBeVisible();
  expect((await requests()).map((booking) => booking.totalCents)).toEqual([32_500]);
});

test("CA-8: moto ocupada antes do envio avisa, não registra e mantém o contato", async ({
  page,
  createModel,
}) => {
  const { url, occupy, requests } = await createModel();
  const ui = screen(page);
  const phone = newPhone();
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page, phone);

  await occupy(day(2), day(7));
  await ui.submit.click();
  await expect(ui.summary).toContainText(text.unavailableOnSubmit);
  await expect(ui.submit).toBeDisabled();
  await expect(ui.name).toHaveValue("Pessoa de Teste");
  await expect(ui.phone).toHaveValue(phone);
  expect(await requests()).toEqual([]);
});

test("CA-11: com a resposta perdida, tocar de novo devolve o mesmo pedido", async ({
  page,
  createModel,
}) => {
  const { url, occupy, requests } = await createModel();
  const ui = screen(page);
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page);

  const { promise: tappedTwice, resolve: loseResponse } = Promise.withResolvers<void>();
  await page.route(
    "**/api/bookings",
    async (route) => {
      await route.fetch();
      await tappedTwice;
      await route.abort();
    },
    { times: 1 },
  );
  await ui.submit.dblclick();
  loseResponse();
  await expect(ui.alert).toContainText(text.submitFailed);
  const [booking] = await requests();
  if (!booking) throw new Error("O pedido não foi registrado.");

  await occupy(day(2), day(7));
  await ui.retry.click();
  await expect(ui.confirmed).toBeVisible();
  await expect(ui.main).toContainText(booking.code);
  expect(await requests()).toHaveLength(1);
});

test("CA-10: consulta que falha e envio sem resposta em 10 s oferecem nova tentativa", async ({
  page,
  createModel,
}) => {
  const { url, requests } = await createModel();
  const ui = screen(page);
  await page.clock.install();
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page);

  await page.route("**/availability?*", (route) => route.abort(), { times: 1 });
  await ui.end.fill(day(8));
  await expect(ui.summary).toContainText(text.checkFailed);
  await expect(ui.submit).toBeDisabled();
  await ui.retry.click();
  await expect(ui.summary).toContainText(text.available);

  // Nunca responde: quem encerra a espera é o prazo da página, adiantado pelo relógio.
  const sent = page.waitForRequest("**/api/bookings");
  await page.route("**/api/bookings", () => {}, { times: 1 });
  await ui.submit.click();
  await sent;
  await page.clock.fastForward(10_000);
  await expect(ui.alert).toContainText(text.submitFailed);
  await expect(ui.name).toHaveValue("Pessoa de Teste");
  await ui.retry.click();
  await expect(ui.confirmed).toBeVisible();
  expect(await requests()).toHaveLength(1);
});

test("CA-13: moto inexistente mostra que não foi encontrada e leva ao catálogo", async ({
  page,
}) => {
  await page.goto("/motos/e2e-nao-existe");
  await expect(page.getByRole("heading", { name: "Moto não encontrada" })).toBeVisible();
  await page.getByRole("link", { name: "Ver as motos" }).click();
  await expect(page).toHaveURL("/motos");
});
