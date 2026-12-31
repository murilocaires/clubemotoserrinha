import { randomUUID } from "node:crypto";
import { panel, signIn } from "./panel.ts";
import { day, expect, expectNoSideScroll, test } from "./support.ts";

test("a agenda mostra a reserva nos dias dela e abre o pedido", async ({
  page,
  admin,
  createModel,
  db,
}) => {
  // Nome que vem primeiro: a agenda é paginada e ordenada por modelo.
  const model = await createModel();
  await db.bikeModel.update({ where: { id: model.model.id }, data: { name: "0 Agenda" } });
  await model.occupy(day(2), day(5));
  const [booking] = await db.booking.findMany({ where: { modelId: model.model.id } });
  await db.booking.update({
    where: { id: booking?.id ?? "" },
    data: { customerName: "Ana Teste" },
  });

  await signIn(page, admin);
  await page.goto("/admin/agenda");
  await expectNoSideScroll(page);
  const link = page.getByRole("link", { name: /^Ana Teste, Confirmada/ });
  await expect(link).toBeVisible();
  await expect(page.locator("td", { has: link })).toHaveAttribute("colspan", "3");

  await page.getByRole("link", { name: "Próximos dias" }).click();
  await expect(page.getByLabel("Mostrar a partir de")).toHaveValue(day(14));
  await expect(link).toHaveCount(0);
  await page.getByLabel("Mostrar a partir de").fill(day(4));
  await panel(page).button("Mostrar").click();
  await expect(page.locator("td", { has: link })).toHaveAttribute("colspan", "1");
  await link.click();
  await expect(panel(page).heading(`Pedido ${booking?.code}`)).toBeVisible();
});

test("acha o cliente sem acento, sem pôr o nome no endereço, e vê os outros pedidos", async ({
  page,
  admin,
  createModel,
  db,
}) => {
  const surname = randomUUID().slice(0, 8);
  const model = await createModel();
  const first = await model.request(day(2), day(7));
  const last = await model.request(day(8), day(13));
  await db.booking.updateMany({
    where: { modelId: model.model.id },
    data: { customerName: `Fátima ${surname}`, customerPhone: first.customerPhone },
  });

  await signIn(page, admin);
  await page.goto("/admin/clientes");
  await expect(page.getByText(/clientes? encontrados?/)).toBeVisible();
  await expectNoSideScroll(page);
  await page.getByLabel("Buscar por nome ou WhatsApp").fill(`fatima ${surname}`);
  await page.keyboard.press("Enter");
  await expect(page.getByText("1 cliente encontrado")).toBeVisible();
  await expect(page.getByText("2 pedidos · 0 locações")).toBeVisible();
  expect(page.url()).toMatch(/\/admin\/clientes$/);

  await page.getByRole("link", { name: `Fátima ${surname}` }).click();
  await expect(panel(page).heading(`Pedido ${last.code}`)).toBeVisible();
  await expect(panel(page).heading("Outros pedidos deste WhatsApp")).toBeVisible();
  await expect(page.getByText(first.code)).toBeVisible();
});

test("a mudança de preço aparece no histórico", async ({ page, admin, createModel }) => {
  const model = await createModel();
  await signIn(page, admin);
  await page.goto(`/admin/frota/${model.model.id}`);
  await page.getByLabel("Dia (R$)").fill("77,70");
  await panel(page).button("Salvar dados").click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();
  await page.goto("/admin/historico");
  await expectNoSideScroll(page);
  const entry = page.getByRole("listitem").filter({ hasText: model.model.name });
  await expect(entry).toContainText(/Dia: R\$\s60,00 → R\$\s77,70/);
  await expect(entry).toContainText("Equipe de Teste");
});

test("troca a própria senha e continua dentro", async ({ page, newAdmin }) => {
  await signIn(page, newAdmin);
  await page.goto("/admin/senha");
  await expectNoSideScroll(page);
  const [current, next] = [page.getByLabel("Senha atual"), page.getByLabel("Nova senha")];
  await current.fill("errada");
  await next.fill("curta");
  await panel(page).button("Trocar senha").click();
  await expect(next).toBeFocused();
  await next.fill("uma frase bem longa");
  await panel(page).button("Trocar senha").click();
  await expect(page.getByText("A senha atual não confere.")).toBeVisible();
  await current.fill(newAdmin.password);
  await panel(page).button("Trocar senha").click();
  await expect(page.getByText("Senha trocada.")).toBeVisible();
  await page.goto("/admin");
  await expect(panel(page).heading("Olá, Equipe")).toBeVisible();
});
