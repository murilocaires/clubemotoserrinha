import { randomBytes } from "node:crypto";
import { z } from "zod";

const configSchema = z.object({
  API_HOST: z.string().default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(0).max(65535).default(3333),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  TRUSTED_PROXIES: z.string().default("loopback"),
  IP_HASH_SECRET: z.string().min(32).optional(),
});

/** Só desenvolvimento e teste, declarados, afrouxam a segurança: esquecer NODE_ENV não. */
const isProduction = (env: NodeJS.ProcessEnv) =>
  env.NODE_ENV !== "development" && env.NODE_ENV !== "test";

/** Variável vazia conta como ausente, para o .env.example poder ser copiado como está. */
export function loadConfig(env: NodeJS.ProcessEnv) {
  const filled = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const { IP_HASH_SECRET, ...config } = configSchema.parse(filled);
  const secureCookies = isProduction(env);
  if (!IP_HASH_SECRET && secureCookies) {
    throw new Error("IP_HASH_SECRET é obrigatória em produção.");
  }
  return {
    ...config,
    secureCookies,
    IP_HASH_SECRET: IP_HASH_SECRET ?? randomBytes(32).toString("hex"),
  };
}
