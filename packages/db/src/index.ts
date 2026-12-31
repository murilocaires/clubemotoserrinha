import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "./generated/client.ts";
import { databaseUrl } from "./url.ts";

export type Database = PrismaClient;
/** O que serve dentro e fora de transação. */
export type DatabaseClient = Prisma.TransactionClient;

export function createDatabase(connectionString = databaseUrl()): Database {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 }),
  });
}

/** Violação de `UNIQUE`. */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
