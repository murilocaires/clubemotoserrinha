import { expect, type Page } from "@playwright/test";

export const panel = (page: Page) => ({
  email: page.getByLabel("E-mail"),
  password: page.getByLabel("Senha"),
  signIn: page.getByRole("button", { name: "Entrar" }),
  button: (name: string) => page.getByRole("button", { name, exact: true }),
  heading: (name: string | RegExp) => page.getByRole("heading", { name }),
  main: page.getByRole("main"),
});

export async function signIn(page: Page, { email, password }: { email: string; password: string }) {
  const screen = panel(page);
  await page.goto("/entrar");
  await screen.email.fill(email);
  await screen.password.fill(password);
  await screen.signIn.click();
  await expect(page).toHaveURL(/\/admin$/);
}
