import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client.ts";
import { databaseUrl } from "./url.ts";

export type Database = PrismaClient;

export function createDatabase(connectionString = databaseUrl()): Database {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 }),
  });
}
