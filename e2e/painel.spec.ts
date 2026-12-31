import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { day, expect, expectNoSideScroll, test } from "./support.ts";

const panel = (page: Page) => ({
  email: page.getByLabel("E-mail"),
  password: page.getByLabel("Senha"),
  signIn: page.getByRole("button", { name: "Entrar" }),
  button: (name: string) => page.getByRole("button", { name, exact: true }),
  heading: (name: string | RegExp) => page.getByRole("heading", { name }),
  main: page.getByRole("main"),
});

async function signIn(page: Page, { email, password }: { email: string; password: string }) {
  const screen = panel(page);
  await page.goto("/entrar");
  await screen.email.fill(email);
  await screen.password.fill(password);
  await screen.signIn.click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("sem entrar, o painel leva para a tela de login", async ({ page }) => {
  for (const path of ["/admin", "/admin/pedidos", `/admin/pedidos/${randomUUID()}`]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar$/);
  }
  await expectNoSideScroll(page);
});

test("senha errada explica, guarda o e-mail e deixa tentar de novo", async ({ page, admin }) => {
  const screen = panel(page);
  await page.goto("/entrar");
  await screen.signIn.click();
  await expect(page.getByText("Digite um e-mail válido.")).toBeVisible();
  await expect(screen.email).toBeFocused();
  await screen.email.fill(admin.email);
  await screen.password.fill("errada");
  await screen.password.press("Enter");
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await expect(screen.email).toHaveValue(admin.email);
  await expect(screen.password).toBeFocused();
  await screen.password.fill(admin.password);
  await screen.password.press("Enter");
  await expect(screen.heading("Olá, Equipe")).toBeVisible();
});

test("sair encerra a sessão, inclusive para o cookie copiado", async ({ page, admin }) => {
  await signIn(page, admin);
  const cookies = await page.context().cookies();
  expect(cookies.find(({ name }) => name === "clube_sessao")).toMatchObject({
    httpOnly: true,
    sameSite: "Lax",
  });
  const menu = page.getByRole("button", { name: "Abrir menu" });
  if (await menu.isVisible()) await menu.click();
  await panel(page).button("Sair").click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.context().addCookies(cookies);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("confirma, entrega e recebe a moto de um pedido", async ({ page, admin, createModel }) => {
  const model = await createModel({ units: 2 });
  const { id, code } = await model.request(day(0), day(5));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  const screen = panel(page);
  await expect(screen.heading(`Pedido ${code}`)).toBeVisible();
  await expectNoSideScroll(page);

  await screen.main.getByRole("radio").last().check();
  await screen.button("Confirmar reserva").click();
  await expect(page.getByText("Reserva confirmada. Avise o cliente")).toBeVisible();
  await expect(page.getByRole("link", { name: "Abrir conversa no WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/55\d{11}\?text=.*confirmada/,
  );

  // Só com teclado: a pergunta recebe o foco no botão que resolve.
  await screen.button("Registrar retirada").press("Enter");
  await expect(page.getByText("O cliente está levando a moto agora?")).toBeVisible();
  await expect(screen.button("Registrar retirada")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Retirada registrada.")).toBeVisible();

  await screen.button("Registrar devolução").click();
  await screen.button("Voltar").click();
  await screen.button("Registrar devolução").click();
  await screen.button("Registrar devolução").click();
  await expect(page.getByText("A moto está livre.")).toBeVisible();
  await expect(page.getByText("Não há mais nada a fazer")).toBeVisible();
  await expect(screen.main.getByRole("listitem").filter({ hasText: "Equipe" })).toHaveCount(3);
});

test("sem moto livre avisa e deixa recusar", async ({ page, admin, createModel }) => {
  const model = await createModel();
  await model.occupy(day(2), day(7));
  const { id } = await model.request(day(3), day(6));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  const screen = panel(page);
  await expect(page.getByText("Nenhuma moto livre nesse período")).toBeVisible();
  await expect(screen.button("Confirmar reserva")).toHaveCount(0);
  await screen.button("Recusar pedido").click();
  await screen.button("Recusar pedido").click();
  await expect(page.getByText("Pedido recusado.")).toBeVisible();
});

test("a moto ocupada por outra pessoa no meio do caminho é recusada com o motivo", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  const { id } = await model.request(day(2), day(7));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  await expect(panel(page).button("Confirmar reserva")).toBeVisible();
  await model.occupy(day(2), day(7));
  await panel(page).button("Confirmar reserva").click();
  await expect(page.getByText("Esta moto não está mais livre nesse período.")).toBeVisible();
  await expect(page.getByText("Nenhuma moto livre nesse período")).toBeVisible();
});

test("a lista filtra por situação e abre o pedido pela linha", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  // Bem antigo, para ser o primeiro da fila de espera.
  const { id } = await model.request(day(2), day(7), new Date("2000-01-01"));
  await signIn(page, admin);
  await expectNoSideScroll(page);
  await page.goto("/admin/pedidos?situacao=pendentes");
  await expectNoSideScroll(page);
  await expect(page.getByRole("link", { name: "Aguardando resposta" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("listitem").filter({ hasText: model.model.name }).click();
  await expect(page).toHaveURL(new RegExp(id));
  await page.goto("/admin/pedidos?situacao=inventada&pagina=9999");
  await expect(page.getByText("Nenhum pedido aqui")).toBeVisible();
  await page.goto(`/admin/pedidos/${randomUUID()}`);
  await expect(panel(page).heading("Pedido não encontrado")).toBeVisible();
});

test("a sessão vencida no meio do trabalho volta para o login", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  const { id } = await model.request(day(2), day(7));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  await expect(panel(page).button("Confirmar reserva")).toBeVisible();
  await page.context().clearCookies();
  await panel(page).button("Confirmar reserva").click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("nenhuma página esbarra na própria política de segurança", async ({ page, admin }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|hydrat/i.test(message.text())) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(String(error)));
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toMatch(/script-src 'self' 'nonce-/);
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  await page.goto("/motos");
  await page.goto("/nao-existe");
  await signIn(page, admin);
  await page.goto("/admin/pedidos");
  expect(problems).toEqual([]);
});
