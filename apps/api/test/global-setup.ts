import { execFileSync } from "node:child_process";
import { createDatabase } from "@clube/db";
import { TEST_DATABASE_URL } from "./database.ts";

export default async function setup() {
  execFileSync("pnpm", ["--filter", "@clube/db", "migrate:deploy"], {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const db = createDatabase(TEST_DATABASE_URL);
  await db.auditLog.deleteMany();
  await db.user.deleteMany();
  await db.loginAttempt.deleteMany();
  await db.booking.deleteMany();
  await db.bike.deleteMany();
  await db.bikeModel.deleteMany();
  await db.$disconnect();
}
