import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";
import { LOCAL_URL } from "./src/url.ts";

const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL || LOCAL_URL },
});
