const LOCAL_URL = "postgresql://clube:clube@localhost:5432/clube";

/** Em produção a variável é obrigatória; fora dela vale o banco do docker-compose. */
export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.NODE_ENV === "production") throw new Error("DATABASE_URL é obrigatória em produção.");
  return LOCAL_URL;
}
