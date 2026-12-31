import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { panel, signIn } from "./panel.ts";
import { day, expect, expectNoSideScroll, newPhone, test } from "./support.ts";

const br = (date: string) => date.split("-").reverse().join("/");

test("prorroga a locação na rua e vê o novo total antes de salvar", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  const { id } = await model.request(day(0), day(5));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  const screen = panel(page);
  await screen.button("Confirmar reserva").click();
  await screen.button("Registrar retirada").click();
  await screen.button("Registrar retirada").click();
  await expect(page.getByText("Retirada registrada.")).toBeVisible();

  await screen.button("Prorrogar ou mudar a devolução").click();
  const end = page.getByLabel("Nova devolução");
  await expect(end).toBeFocused();
  await screen.button("Salvar datas").click();
  await expect(page.getByText("Escolha uma data diferente da atual.")).toBeVisible();
  await end.fill(day(8));
  await expect(page.getByText(/R\$\s480,00/)).toBeVisible();
  await expect(page.getByText(/R\$\s180,00 a mais/)).toBeVisible();
  await expectNoSideScroll(page);
  await screen.button("Salvar datas").click();
  await expect(page.getByText("Datas alteradas. Avise o cliente")).toBeVisible();
  await expect(page.locator("[aria-live]:focus")).toContainText("Datas alteradas");
  await expect(page.getByText(`${br(day(8))} (8 dias)`)).toBeVisible();
  await screen.button("Prorrogar ou mudar a devolução").click();
  await screen.button("Voltar").click();
  await expect(screen.button("Prorrogar ou mudar a devolução")).toBeFocused();
});

test("registra a locação de quem chegou na loja e segue para a entrega", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel({ units: 2 });
  await signIn(page, admin);
  await page.goto("/admin/pedidos");
  await page.getByRole("link", { name: "Nova locação" }).click();
  const screen = panel(page);
  await expect(page.getByLabel("Retirada")).toHaveValue(day(0));
  await page.getByLabel("Devolução").fill(day(3));
  await screen.button("Ver motos livres").click();

  const plate = `E2E${model.model.name.split(" ").at(-1)}1`;
  await screen.button("Registrar locação").click();
  await expect(page.getByRole("alert").filter({ hasText: "Escolha uma moto" })).toBeVisible();
  await page.getByRole("radio", { name: plate }).check();
  await screen.button("Registrar locação").click();
  await expect(page.getByText("Digite seu nome.")).toBeVisible();
  await page.getByLabel("Nome").fill("Pessoa de Teste");
  await page.getByLabel("WhatsApp").fill(newPhone());
  await expect(screen.main.getByText(`${model.model.name}: 3 diárias`)).toBeVisible();
  await expectNoSideScroll(page);
  await screen.button("Registrar locação").click();

  await expect(screen.heading(/^Pedido /)).toBeVisible();
  await expect(page.getByText("Locação feita na loja")).toBeVisible();
  await expect(page.getByText("Pedido feito pelo site")).toHaveCount(0);
  await expect(screen.main.getByText(plate).first()).toBeVisible();
  await expect(screen.button("Registrar retirada")).toBeVisible();
});

test("resposta perdida no balcão: confirmar repete o mesmo registro, sem duplicar", async ({
  page,
  admin,
  db,
  createModel,
}) => {
  const { model } = await createModel({ units: 2 });
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/novo?retirada=${day(0)}&devolucao=${day(3)}`);
  const screen = panel(page);
  await page.getByLabel("Nome").fill("Pessoa de Teste");
  await page.getByLabel("WhatsApp").fill(newPhone());
  // Trocar as datas não apaga o que já foi digitado.
  await page.getByLabel("Devolução").fill(day(4));
  await screen.button("Ver motos livres").click();
  await expect(page.getByText("Total para 4 dias")).toBeVisible();
  await expect(page.getByLabel("Nome")).toHaveValue("Pessoa de Teste");

  await page.getByRole("radio", { name: `E2E${model.name.split(" ").at(-1)}0` }).check();
  await page.route("**/api/admin/bookings", async (route) => {
    await route.fetch();
    await route.abort();
  });
  await screen.button("Registrar locação").click();
  await expect(page.getByText("Não sabemos se a locação foi registrada.")).toBeVisible();
  await expect(screen.button("Registrar locação")).toHaveCount(0);
  await page.unroute("**/api/admin/bookings");
  await screen.button("Confirmar registro").click();
  await expect(screen.heading(/^Pedido /)).toBeVisible();
  expect(await db.booking.count({ where: { modelId: model.id } })).toBe(1);
});

test("no balcão, a recusa na confirmação recebe o foco e some ao trocar as datas", async ({
  page,
  admin,
  createModel,
}) => {
  const { model, occupy } = await createModel({ units: 2 });
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/novo?retirada=${day(0)}&devolucao=${day(3)}`);
  const screen = panel(page);
  await page.getByLabel("Nome").fill("Pessoa de Teste");
  await page.getByLabel("WhatsApp").fill(newPhone());
  await page.getByRole("radio", { name: `E2E${model.name.split(" ").at(-1)}0` }).check();
  await page.route("**/api/admin/bookings", (route) => route.abort());
  await screen.button("Registrar locação").click();
  await expect(screen.button("Confirmar registro")).toBeVisible();
  await page.unroute("**/api/admin/bookings");
  await occupy(day(0), day(3), 0);
  await screen.button("Confirmar registro").click();
  await expect(page.locator("[aria-live]:focus")).toContainText("não está mais livre");
  await page.getByLabel("Devolução").fill(day(4));
  await screen.button("Ver motos livres").click();
  await expect(page.getByText("Total para 4 dias")).toBeVisible();
  await expect(page.getByText("não está mais livre")).toHaveCount(0);
});

test("dá acesso a um atendente, que só vê o que é dele, e depois tira", async ({
  page,
  browser,
  db,
  newAdmin,
}) => {
  const id = randomUUID().slice(0, 8);
  const email = `e2e-${id}@example.com`;
  const name = `Lia Fictícia ${id}`;
  const screen = panel(page);
  try {
    await signIn(page, newAdmin);
    await page.goto("/admin/equipe");
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Sua senha").fill("errada");
    await screen.button("Criar acesso").click();
    await expect(page.getByText("A senha não confere.")).toBeVisible();
    await page.getByLabel("Sua senha").fill(newAdmin.password);
    await screen.button("Criar acesso").click();
    const link = page.getByText(/\/nova-senha\?equipe=1#/);
    await expect(link).toBeVisible();
    await expectNoSideScroll(page);

    const other = await browser.newContext();
    const theirs: Page = await other.newPage();
    await theirs.goto(await link.innerText());
    await expect(theirs.getByText("Pelo menos 12 caracteres")).toBeVisible();
    await theirs.getByLabel("Nova senha").fill("moto verde");
    await panel(theirs).button("Salvar senha").click();
    await expect(theirs.getByText("Use pelo menos 12 caracteres.")).toBeVisible();
    await theirs.getByLabel("Nova senha").fill("moto verde na serra");
    await panel(theirs).button("Salvar senha").click();
    await expect(theirs.getByText("Senha criada.")).toBeVisible();
    await signIn(theirs, { email, password: "moto verde na serra" });
    for (const path of ["/admin/equipe", "/admin/frota", "/admin/historico"]) {
      await theirs.goto(path);
      await expect(theirs).toHaveURL(/\/admin$/);
      await expect(theirs.locator(`nav a[href="${path}"]`)).toHaveCount(0);
    }
    await theirs.goto("/admin/pedidos");
    await expect(panel(theirs).heading("Pedidos")).toBeVisible();

    await page.getByRole("button", { name: `Mudar acesso de ${name}` }).click();
    const row = page.getByRole("listitem").filter({ hasText: name });
    await row.getByLabel("Sua senha").fill(newAdmin.password);
    await row.getByRole("button", { name: "Tirar acesso" }).click();
    await expect(page.getByText("Acesso retirado.")).toBeVisible();
    await expect(row.getByText("Sem acesso")).toBeVisible();
    await theirs.goto("/admin/pedidos");
    await expect(theirs).toHaveURL(/\/entrar$/);
    await other.close();
  } finally {
    await db.auditLog.deleteMany({
      where: { user: { OR: [{ email }, { email: newAdmin.email }] } },
    });
    await db.user.deleteMany({ where: { email } });
  }
});

test("painel aberto avisa quando chega pedido novo", async ({ page, admin, createModel }) => {
  const model = await createModel();
  await signIn(page, admin);
  const firstCheck = page.waitForResponse(/\/api\/admin\/bookings\/latest/);
  await page.goto("/admin/agenda");
  expect((await firstCheck).status()).toBe(200);
  await panel(page).button("Ativar som dos pedidos novos").click();
  await expect(panel(page).button("Desativar som dos pedidos novos")).toBeVisible();

  const { id, code } = await model.request(day(2), day(4));
  // Só este pedido: outro teste ao mesmo tempo também cria os seus.
  const latest = {
    id,
    modelName: model.model.name,
    createdAt: new Date(Date.now() + 60_000).toISOString(),
  };
  await page.route("**/api/admin/bookings/latest", (route) => route.fulfill({ json: { latest } }));
  // O mesmo que voltar para a aba: consulta na hora, sem esperar os 20 segundos.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText(`Pedido novo: ${model.model.name}`)).toBeVisible();
  await expectNoSideScroll(page);
  await page.getByRole("link", { name: "Ver pedido" }).click();
  await expect(panel(page).heading(`Pedido ${code}`)).toBeVisible();
  await expect(page.getByText("Pedido novo:")).toHaveCount(0);
  await page.reload();
  await expect(panel(page).button("Desativar som dos pedidos novos")).toBeVisible();
});
