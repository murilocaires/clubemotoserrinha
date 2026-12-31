import { randomInt, randomUUID } from "node:crypto";
import type { CreateBookingInput, UserRole } from "@clube/contracts";
import type { Database } from "@clube/db";
import { type AppDependencies, buildApp } from "../src/app.ts";
import { hashPassword } from "../src/modules/auth/password.ts";
import { createSession, sessionCookie } from "../src/modules/auth/session.ts";

/** 22h30 de 10/03/2027 em Serrinha: em UTC já é dia 11. */
export const NOW = new Date("2027-03-11T01:30:00Z");

export const testApp = (dependencies: Pick<AppDependencies, "db"> & Partial<AppDependencies>) =>
  buildApp({
    ipHashSecret: "segredo-so-de-teste-com-32-caracteres",
    trustedProxies: "loopback",
    secureCookies: true,
    now: () => NOW,
    ...dependencies,
  });

type BikeStatus = "AVAILABLE" | "MAINTENANCE" | "INACTIVE";

export async function createModel(
  db: Database,
  options: { isActive?: boolean; units?: BikeStatus[]; dailyOnly?: boolean } = {},
) {
  const { isActive = true, units = ["AVAILABLE"], dailyOnly = false } = options;
  return db.bikeModel.create({
    data: {
      slug: `teste-${randomUUID()}`,
      name: "Moto de teste",
      dailyCents: 6000,
      weeklyCents: dailyOnly ? null : 35000,
      monthlyCents: dailyOnly ? null : 120000,
      isActive,
      bikes: { create: units.map((status) => ({ status, plate: randomUUID() })) },
    },
    include: { bikes: true },
  });
}

export const randomPhone = () => `+55759${randomInt(10_000_000, 100_000_000)}`;
export const randomIp = () =>
  `${randomInt(11, 99)}.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

export const bookingInput = (
  bikeModelSlug: string,
  changes: Partial<CreateBookingInput> = {},
): CreateBookingInput => ({
  idempotencyKey: randomUUID(),
  bikeModelSlug,
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  name: "Pessoa Fictícia",
  phone: randomPhone(),
  expectedTotalCents: 30000,
  ...changes,
});

/** Linha gravada direto no banco: 5 diárias de R$ 60,00, de 10 a 15/03. */
export const bookingRow = (modelId: string) => ({
  code: randomUUID(),
  idempotencyKey: randomUUID(),
  modelId,
  startDate: new Date("2027-03-10T00:00:00Z"),
  endDate: new Date("2027-03-15T00:00:00Z"),
  customerName: "Pessoa Fictícia",
  customerPhone: randomPhone(),
  dailyCents: 6000,
  dailies: 5,
  weeks: 0,
  months: 0,
  totalCents: 30000,
});

export const PASSWORD = "senha só de teste";
const passwordHash = hashPassword(PASSWORD);

/** Conta fictícia já com sessão aberta em `NOW`. */
export async function createUser(db: Database, role: UserRole = "ADMIN") {
  const email = `${randomUUID()}@example.com`;
  const user = await db.user.create({
    data: { email, name: "Equipe de teste", role, passwordHash: await passwordHash },
  });
  const [cookie = ""] = sessionCookie(await createSession(db, user.id, NOW), false).split(";");
  return { ...user, cookie };
}
