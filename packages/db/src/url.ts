export const LOCAL_URL = "postgresql://clube:clube@localhost:5432/clube";

/** Só desenvolvimento e teste, declarados, usam o banco do docker-compose: esquecer NODE_ENV não. */
export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.NODE_ENV === "development" || env.NODE_ENV === "test") return LOCAL_URL;
  throw new Error("DATABASE_URL é obrigatória em produção.");
}
