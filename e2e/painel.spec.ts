import { randomUUID } from "node:crypto";
import { panel, signIn } from "./panel.ts";
import { day, expect, expectNoSideScroll, test } from "./support.ts";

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
  const done = page.getByText("Reserva confirmada. Avise o cliente");
  await expect(done).toBeVisible();
  // O botão usado sumiu: o foco fica no aviso, não volta ao topo da página.
  await expect(page.locator("[aria-live]:focus")).toContainText("Reserva confirmada");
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
  await expect(screen.button("Registrar devolução")).toBeFocused();
  await screen.button("Registrar devolução").click();
  await screen.button("Registrar devolução").click();
  await expect(page.getByText("A moto está livre.")).toBeVisible();
  await expect(page.getByText("Não há mais nada a fazer")).toBeVisible();
  await expect(screen.main.getByRole("listitem").filter({ hasText: "Equipe" })).toHaveCount(3);
});

test("troca a moto da reserva quantas vezes precisar", async ({ page, admin, createModel }) => {
  const model = await createModel({ units: 2 });
  const { id } = await model.request(day(2), day(7));
  await signIn(page, admin);
  await page.goto(`/admin/pedidos/${id}`);
  const screen = panel(page);
  await screen.button("Confirmar reserva").click();
  const history = screen.main.getByRole("listitem").filter({ hasText: "Equipe" });
  await expect(history).toHaveCount(1);
  for (const total of [2, 3]) {
    await screen.main.getByRole("group").locator("summary").click();
    await screen.button("Trocar a moto").click();
    await expect(history).toHaveCount(total);
  }
  const plates = await history.allInnerTexts();
  expect(plates.map((text) => /E2E\w+/.exec(text)?.[0]?.at(-1))).toEqual(["0", "1", "0"]);
});

test("girar o tablet com o menu aberto não trava a página", async ({ page, admin }, {
  project,
}) => {
  test.skip(project.name === "celular", "Só muda de menu em tela grande.");
  await signIn(page, admin);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.getByRole("link", { name: "Frota" }).click();
  await expect(page).toHaveURL(/\/admin\/frota$/);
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
  await expect(page).not.toHaveURL(/9999/);
  await expect(panel(page).heading("Pedidos")).toBeVisible();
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
