import { randomUUID } from "node:crypto";
import { addDays, countDays, quoteRental, todayInBahia } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { databaseUrl } from "@clube/db/url";
import { hashPassword } from "../src/modules/auth/password.ts";
import { saveStaff } from "../src/modules/auth/staff.ts";

const { ADMIN_PASSWORD, CUSTOMER_PASSWORD, NODE_ENV } = process.env;
if (
  NODE_ENV !== "development" ||
  !["localhost", "127.0.0.1"].includes(new URL(databaseUrl()).hostname)
) {
  throw new Error("A demonstração tem dados fictícios e só roda em banco local.");
}
if (!ADMIN_PASSWORD || !CUSTOMER_PASSWORD) throw new Error("Faltam as senhas da demonstração.");

const today = todayInBahia();
/** Situação, modelo, unidade, início e fim em dias a partir de hoje, pessoa, se é da cliente de teste. */
const bookings = [
  ["PENDING", "honda-cg-160", null, 2, 9, "Marina Exemplo", true],
  ["PENDING", "honda-pop-110i", null, 1, 5, "João Fictício", false],
  ["PENDING", "yamaha-factor-150", null, 4, 34, "Rita Modelo", false],
  ["CONFIRMED", "yamaha-factor-150", 0, 0, 7, "Davi Modelo", false],
  ["ACTIVE", "honda-cg-160", 0, -9, -1, "Caio Exemplo", false],
  ["ACTIVE", "honda-pop-110i", 0, -7, 0, "Marina Exemplo", true],
  ["ACTIVE", "yamaha-factor-150", 1, -3, 11, "Nina Exemplo", false],
  ["COMPLETED", "honda-cg-160", 1, -20, -13, "Marina Exemplo", true],
  ["DECLINED", "honda-cg-160", null, -5, -2, "Teo Modelo", false],
] as const;

const db = createDatabase();
try {
  await saveStaff(db, {
    email: "equipe@example.com",
    name: "Camila Exemplo",
    password: ADMIN_PASSWORD,
  });
  const passwordHash = await hashPassword(CUSTOMER_PASSWORD);
  const customer = await db.user.upsert({
    where: { email: "cliente@example.com" },
    create: {
      email: "cliente@example.com",
      name: "Marina Exemplo",
      phone: "+5575900000001",
      role: "CUSTOMER",
      passwordHash,
    },
    update: { passwordHash },
  });

  for (const [index, row] of bookings.entries()) {
    const [status, slug, unit, start, end, customerName, isCustomer] = row;
    const model = await db.bikeModel.findUniqueOrThrow({
      where: { slug },
      include: { bikes: { orderBy: { plate: "asc" } } },
    });
    const { dailyCents, weeklyCents, monthlyCents } = model;
    const rates = { dailyCents, weeklyCents, monthlyCents };
    const [startDate, endDate] = [addDays(today, start), addDays(today, end)];
    const { dailies, weeks, months, totalCents } = quoteRental(
      rates,
      countDays({ startDate, endDate }),
    );
    const code = `DEM${"ABCDEFGHJ"[index]}2345`;
    await db.booking.upsert({
      where: { code },
      update: {},
      create: {
        code,
        idempotencyKey: randomUUID(),
        status,
        modelId: model.id,
        bikeId: unit === null ? null : (model.bikes[unit]?.id ?? null),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        customerId: isCustomer ? customer.id : null,
        customerName,
        customerPhone: isCustomer ? customer.phone : `+557590000010${index}`,
        ...rates,
        dailies,
        weeks,
        months,
        totalCents,
      },
    });
  }
} finally {
  await db.$disconnect();
}
console.log("Contas e pedidos de exemplo prontos.");
