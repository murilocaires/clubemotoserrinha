import { randomInt, randomUUID } from "node:crypto";
import { panel, signIn } from "./panel.ts";
import { expect, expectNoSideScroll, test } from "./support.ts";

const photo = new URL("../apps/web/public/images/pop.webp", import.meta.url).pathname;
const newPlate = () => `EEE${randomInt(10)}E${randomInt(10, 100)}`;

test("cadastra a moto, com foto e placa, e ela aparece no site", async ({ page, admin, db }) => {
  const name = `Moto Nova ${randomUUID().slice(0, 8)}`;
  const plate = newPlate();
  await signIn(page, admin);
  const { button, heading, main } = panel(page);
  try {
    await page.goto("/admin/frota");
    await expectNoSideScroll(page);
    await main.getByRole("link", { name: "Cadastrar moto" }).click();

    await button("Cadastrar e continuar").click();
    await expect(page.getByLabel("Modelo")).toBeFocused();
    await page.getByLabel("Modelo").fill(name);
    await page.getByLabel("Dia (R$)").fill("85.50");
    await button("Cadastrar e continuar").click();
    await expect(page.getByText("Digite um valor em reais")).toBeVisible();
    await expect(page.getByLabel("Modelo")).toHaveValue(name);
    await page.getByLabel("Dia (R$)").fill("85,50");
    await page.getByLabel("Mês (R$)").fill("1.650,00");
    await button("Cadastrar e continuar").click();
    await expect(heading(name)).toBeVisible();
    await expectNoSideScroll(page);

    await page.getByLabel("Placa").fill("errada");
    await button("Acrescentar moto").click();
    await expect(page.getByText("Digite a placa, como ABC1D23.")).toBeVisible();
    await page.getByLabel("Placa").fill(`${plate.slice(0, 3).toLowerCase()}-${plate.slice(3)}`);
    await button("Acrescentar moto").click();
    await expect(page.getByLabel(`Situação da ${plate}`)).toHaveValue("AVAILABLE");
    await expect(page.getByLabel("Placa", { exact: true })).toHaveValue("");

    const chooser = page.locator("input[type=file]");
    await chooser.setInputFiles({
      name: "a.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("a"),
    });
    await expect(page.getByText("Escolha uma foto JPG, PNG ou WebP")).toBeVisible();
    await chooser.setInputFiles(photo);
    await expect(page.getByText("Foto salva.")).toBeVisible();

    await button("Colocar no site").click();
    await expect(page.getByText("Este modelo está no site.")).toBeVisible();

    await page.goto("/motos");
    const picture = page.getByRole("img", { name });
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveJSProperty("complete", true);
    expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText("85,50").first()).toBeVisible();

    const model = await db.bikeModel.findFirstOrThrow({ where: { name } });
    await page.goto(`/admin/frota/${model.id}`);
    await page.getByLabel(`Situação da ${plate}`).selectOption("INACTIVE");
    await button("Salvar situação").click();
    await expect(page.getByText("Situação salva.")).toBeVisible();
    await expect(page.getByText("pelo menos uma moto que não esteja inativa")).toBeVisible();
    await button("Excluir modelo").click();
    await button("Voltar").click();
    await expect(button("Excluir modelo")).toBeFocused();
    await button("Excluir modelo").click();
    await button("Excluir modelo").click();
    await expect(page).toHaveURL(/\/admin\/frota$/);
    await expect(page.getByText(name)).toHaveCount(0);
  } finally {
    await db.bike.deleteMany({ where: { model: { name } } });
    await db.bikeModel.deleteMany({ where: { name } });
  }
});

test("muda o preço e o site acompanha; moto com reserva não é inativada", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  await model.occupy("2030-01-01", "2030-01-05");
  await signIn(page, admin);
  await page.goto(`/admin/frota/${model.model.id}`);
  await page.getByLabel("Dia (R$)").fill("99");
  await panel(page).button("Salvar dados").click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();

  const status = page.getByLabel(/^Situação da /);
  await status.selectOption("INACTIVE");
  await panel(page).button("Salvar situação").click();
  await expect(page.getByText("tem reserva confirmada ou em andamento")).toBeVisible();
  await expect(status).toHaveValue("AVAILABLE");
  await expect(panel(page).button("Excluir modelo")).toHaveCount(0);

  await page.goto(`/motos/${model.model.slug}`);
  await expect(page.getByText("99,00").first()).toBeVisible();
});

test("excluir a placa pergunta antes, e o foco não se perde", async ({
  page,
  admin,
  createModel,
}) => {
  const model = await createModel();
  await signIn(page, admin);
  await page.goto(`/admin/frota/${model.model.id}`);
  const { button } = panel(page);
  const remove = page.getByRole("button", { name: /^Excluir (?!modelo)/ });
  await remove.click();
  await button("Voltar").click();
  await expect(remove).toBeFocused();

  // Recusada: a moto ganhou uma reserva depois de a tela abrir.
  await model.occupy("2030-01-01", "2030-01-05");
  await remove.click();
  await expect(button("Excluir")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("já teve reservas e não pode ser excluída")).toBeVisible();
  await expect(page.locator(":focus")).toContainText("já teve reservas");
});
