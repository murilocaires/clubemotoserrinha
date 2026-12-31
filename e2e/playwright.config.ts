import { defineConfig, devices } from "@playwright/test";

const WEB = "http://localhost:3100";
const API = "http://127.0.0.1:3433";
// Web cuja api não existe, para exercitar a tela de erro.
export const BROKEN_WEB = "http://localhost:3101";

/** Usa a versão de produção: rode `pnpm build`, `pnpm db:migrate` e `pnpm db:seed` antes. */
export default defineConfig({
  testDir: ".",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: WEB, locale: "pt-BR", timezoneId: "America/Bahia", trace: "retain-on-failure" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter @clube/api start",
      url: `${API}/health`,
      env: { NODE_ENV: "development", API_PORT: "3433", LOG_LEVEL: "warn" },
    },
    { command: "pnpm --filter @clube/web start -p 3100", url: WEB, env: { API_URL: API } },
    {
      command: "pnpm --filter @clube/web start -p 3101",
      port: 3101,
      env: { API_URL: "http://127.0.0.1:3499" },
    },
  ],
});
