import { createDatabase } from "@clube/db";
import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { startPersonalDataCleanup } from "./modules/bookings/cleanup.ts";

const config = loadConfig(process.env);
const db = createDatabase();
const app = await buildApp({
  db,
  ipHashSecret: config.IP_HASH_SECRET,
  trustedProxies: config.TRUSTED_PROXIES,
  secureCookies: process.env.NODE_ENV === "production",
  log: { level: config.LOG_LEVEL },
});
const stopCleanup = startPersonalDataCleanup(db, app.log);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    stopCleanup();
    await app.close();
    await db.$disconnect();
    process.exit(0);
  });
}

await app.listen({ host: config.API_HOST, port: config.API_PORT });
