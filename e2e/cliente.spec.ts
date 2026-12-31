import type { Page } from "@playwright/test";
import { panel, signIn } from "./panel.ts";
import {
  day,
  expect,
  expectNoSideScroll,
  fillContact,
  openAvailable,
  screen,
  test,
} from "./support.ts";

type Customer = { name: string; phone: string; email: string; password: string };

async function fillRegister(page: Page, customer: Customer) {
  await page.getByLabel("Nome").fill(customer.name);
  await page.getByLabel("WhatsApp").fill(customer.phone);
  await page.getByLabel("E-mail").fill(customer.email);
  await page.getByLabel("Senha").fill(customer.password);
}

async function register(page: Page, customer: Customer) {
  await page.goto("/criar-conta");
  await fillRegister(page, customer);
  await panel(page).button("Criar conta").click();
  await expect(panel(page).heading("Olá, Bia")).toBeVisible();
}

test("CA-1 e 3: pede sem conta, cria a conta na confirmação e o pedido aparece nela", async ({
  page,
  customer,
  createModel,
}) => {
  const { model, url } = await createModel();
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page);
  await screen(page).submit.click();
  await expect(screen(page).confirmed).toBeVisible();
  await expectNoSideScroll(page);
  await page.getByRole("link", { name: "Criar conta" }).click();

  await expect(panel(page).heading("Criar conta")).toBeVisible();
  await expectNoSideScroll(page);
  await fillRegister(page, { ...customer, password: "123" });
  await panel(page).button("Criar conta").click();
  await expect(page.getByLabel("Senha")).toBeFocused();
  await expect(page.getByText("Use pelo menos 8 caracteres.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(customer.email);
  await page.getByLabel("Senha").fill(customer.password);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText("Este pedido é seu?")).toBeVisible();
  await expectNoSideScroll(page);
  await panel(page).button("Sim, trazer para a conta").click();
  await expect(page.locator(":focus")).toContainText("O pedido agora está na sua conta.");
  await expect(page.getByRole("link", { name: model.name })).toBeVisible();
  await expect(page.getByText("Aguardando resposta")).toBeVisible();
  await expectNoSideScroll(page);
});

test("CA-1: e-mail repetido é apontado no campo", async ({ page, customer }) => {
  await register(page, customer);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.goto("/criar-conta");
  await fillRegister(page, customer);
  await panel(page).button("Criar conta").click();
  await expect(page.getByText("Este e-mail já tem conta. Entre com ele.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeFocused();
});

test("CA-2: cada conta vai para a sua área e não abre a outra", async ({
  page,
  customer,
  admin,
}) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/entrar$/);
  await register(page, customer);
  await page.goto("/admin/pedidos");
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await signIn(page, admin);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/admin$/);
});

test("CA-4, 5 e 7: pede com a conta, vê o que acontece agora e cancela", async ({
  page,
  customer,
  createModel,
}) => {
  const { model, url } = await createModel();
  await register(page, customer);
  await openAvailable(page, url(day(2), day(7)));
  await expect(screen(page).name).toHaveValue(customer.name);
  await expect(screen(page).phone).toHaveValue(customer.phone);
  await screen(page).submit.click();
  await page.getByRole("link", { name: "Ver minhas reservas" }).click();
  await page.getByRole("link", { name: model.name }).click();
  await expect(panel(page).heading("A moto ainda não está reservada")).toBeVisible();
  await expectNoSideScroll(page);

  const { button } = panel(page);
  await button("Cancelar pedido").click();
  await button("Voltar").click();
  await expect(button("Cancelar pedido")).toBeFocused();
  await button("Cancelar pedido").click();
  await expect(button("Cancelar pedido")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Pedido cancelado.")).toBeVisible();
  await expect(page.locator(":focus")).toContainText("Pedido cancelado.");
  await expect(panel(page).heading("Este pedido foi cancelado")).toBeVisible();
  await page.getByRole("link", { name: "Minhas reservas" }).first().click();
  await expect(panel(page).heading("Histórico")).toBeVisible();
  await expect(page.getByText("Nenhuma reserva em aberto")).toBeVisible();
});

test("CA-6: a reserva de outra pessoa aparece como inexistente", async ({
  page,
  customer,
  createModel,
}) => {
  const other = await (await createModel()).request(day(2), day(4));
  await register(page, customer);
  await page.goto(`/app/reservas/${other.id}`);
  await expect(panel(page).heading("Reserva não encontrada")).toBeVisible();
  await expect(page.getByText(other.code)).toHaveCount(0);
});

test("CA-8 e 10: muda os dados e exclui a conta", async ({ page, customer }) => {
  await register(page, customer);
  await page.getByRole("link", { name: "Meus dados" }).click();
  await expect(panel(page).heading("Meus dados")).toBeVisible();
  await expectNoSideScroll(page);
  const phone = page.getByLabel("WhatsApp", { exact: true });
  await phone.fill("123");
  await panel(page).button("Salvar dados").click();
  await expect(phone).toBeFocused();
  await phone.fill("(75) 90000-1234");
  await panel(page).button("Salvar dados").click();
  await expect(page.getByText("Digite sua senha.").first()).toBeVisible();
  await page.getByLabel("Sua senha, para mudar o WhatsApp").fill(customer.password);
  await panel(page).button("Salvar dados").click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();
  await page.reload();
  await expect(phone).toHaveValue("(75) 90000-1234");

  await panel(page).button("Excluir minha conta").click();
  const password = page.getByLabel("Senha", { exact: true });
  await expect(password).toBeFocused();
  await password.fill("errada");
  await panel(page).button("Excluir para sempre").click();
  await expect(page.getByText("A senha não confere.")).toBeVisible();
  await password.fill(customer.password);
  await panel(page).button("Excluir para sempre").click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("CA-9: a equipe gera o link e o cliente cria outra senha", async ({
  page,
  customer,
  admin,
  createModel,
  db,
}) => {
  await register(page, customer);
  const request = await (await createModel()).request(day(2), day(4));
  const { id } = await db.user.findUniqueOrThrow({ where: { email: customer.email } });
  await db.booking.update({ where: { id: request.id }, data: { customerId: id } });
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);

  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${request.id}`);
  await panel(page).button("Esqueceu a senha? Gerar link").click();
  const send = page.getByRole("link", { name: "Enviar link no WhatsApp da conta" });
  await expect(send).toBeFocused();
  const chat = new URL((await send.getAttribute("href")) ?? "");
  expect(chat.pathname).toBe(`/55${customer.phone.replace(/\D/g, "")}`);
  const [link = ""] = chat.searchParams.get("text")?.match(/http\S+/) ?? [];
  await expectNoSideScroll(page);

  await page.goto("/admin/clientes");
  await page.getByLabel("E-mail da conta").fill(customer.email);
  await panel(page).button("Esqueceu a senha? Gerar link").click();
  await expect(send).toBeFocused();
  await expectNoSideScroll(page);
  const newer = new URL((await send.getAttribute("href")) ?? "").searchParams.get("text");
  const [newerLink = ""] = newer?.match(/http\S+/) ?? [];
  expect(newerLink).not.toBe(link);

  await page.context().clearCookies();
  await page.goto("/nova-senha");
  await page.getByLabel("Nova senha").fill("outra moto 9");
  await panel(page).button("Salvar senha").click();
  await expect(page.getByText("Este link está incompleto.")).toBeVisible();
  await page.goto("about:blank");
  await page.goto(newerLink);
  await page.getByLabel("Nova senha").fill("outra moto 9");
  await panel(page).button("Salvar senha").click();
  await expect(page.getByText("Senha criada.")).toBeVisible();
  await panel(page).main.getByRole("link", { name: "Entrar" }).click();
  await panel(page).email.fill(customer.email);
  await panel(page).password.fill("outra moto 9");
  await panel(page).signIn.click();
  await expect(page).toHaveURL(/\/app$/);
});

test("CA-11: a página de privacidade abre pelo rodapé", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacidade" }).click();
  await expect(panel(page).heading("Privacidade")).toBeVisible();
  await expect(page.getByText("5 anos depois da devolução")).toBeVisible();
  await expectNoSideScroll(page);
});

test("sair da conta não deixa o pedido na aba para a próxima pessoa", async ({
  page,
  customer,
  createModel,
}) => {
  const { url } = await createModel();
  await register(page, customer);
  await openAvailable(page, url(day(2), day(7)));
  await screen(page).submit.click();
  await expect(page.getByText("Este pedido está na sua conta.")).toBeVisible();
  await page.reload();
  await expect(screen(page).confirmed).toBeVisible();
  await expect(page.getByText("Este pedido está na sua conta.")).toHaveCount(0);
  await page.goto("/app");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test("CA-3: quem diz que o pedido não é seu não o leva para a conta", async ({
  page,
  customer,
  createModel,
}) => {
  const { model, url } = await createModel();
  await openAvailable(page, url(day(2), day(7)));
  await fillContact(page);
  await screen(page).submit.click();
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(panel(page).heading("Criar conta")).toBeVisible();
  await fillRegister(page, customer);
  await panel(page).button("Criar conta").click();
  await panel(page).button("Não é meu").click();
  await expect(page.locator(":focus")).toContainText("Tudo bem");
  await page.reload();
  await expect(page.getByText("Nenhuma reserva em aberto")).toBeVisible();
  await expect(page.getByText("Este pedido é seu?")).toHaveCount(0);
  await expect(page.getByRole("link", { name: model.name })).toHaveCount(0);
});

test("a equipe corrige e apaga o contato a pedido", async ({ page, admin, createModel }) => {
  const { id } = await (await createModel()).request(day(2), day(4));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  const { button } = panel(page);
  await expect(button("Apagar contato")).toHaveCount(0);
  await button("Corrigir contato").click();
  await page.getByLabel("Nome").fill("");
  await button("Salvar contato").click();
  await expect(page.getByLabel("Nome")).toBeFocused();
  await page.getByLabel("Nome").fill("Nome Corrigido");
  await expectNoSideScroll(page);
  await button("Salvar contato").click();
  await expect(page.locator(":focus")).toContainText("Contato corrigido.");
  await expect(page.getByText("Nome Corrigido")).toBeVisible();

  await button("Recusar pedido").click();
  await button("Recusar pedido").click();
  await button("Apagar contato").click();
  await button("Voltar").click();
  await expect(button("Apagar contato")).toBeFocused();
  await button("Apagar contato").click();
  await button("Apagar contato").click();
  await expect(page.locator(":focus")).toContainText("Contato apagado.");
  await expect(page.getByText("Nome Corrigido")).toHaveCount(0);
  await expect(page.getByText("Contato apagado a pedido")).toBeVisible();
});
