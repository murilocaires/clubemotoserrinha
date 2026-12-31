import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// O .env fica na raiz do monorepo; variável já definida no ambiente tem prioridade.
const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

const config: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@clube/contracts"],
};

export default config;
