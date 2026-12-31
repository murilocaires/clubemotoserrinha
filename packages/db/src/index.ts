import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "./generated/client.ts";
import { databaseUrl } from "./url.ts";

export type { Prisma } from "./generated/client.ts";
export { databaseUrl } from "./url.ts";
export type Database = PrismaClient;
/** O que serve dentro e fora de transação. */
export type DatabaseClient = Prisma.TransactionClient;

export function createDatabase(connectionString = databaseUrl()): Database {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 }),
  });
}

/** A mudança esbarra em outra reserva da mesma unidade (`Booking_no_overlap` ou `Booking_one_active`). */
export const isBikeConflict = (error: unknown): boolean =>
  /Booking_no_overlap|Booking_one_active/.test(String(error));

/** O banco desfez a transação porque ela e outra esperavam uma pela outra. */
export const isDeadlock = (error: unknown): boolean =>
  (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") ||
  /40P01|deadlock detected/.test(String(error));

/** O registro ligado foi excluído no meio do caminho. */
export const isMissingReference = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";

/** Violação de `UNIQUE`. */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
