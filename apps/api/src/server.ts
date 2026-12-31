import { createDatabase } from "@clube/db";
import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";

const config = loadConfig(process.env);
const db = createDatabase();
const app = await buildApp({ db, log: { level: config.LOG_LEVEL } });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.$disconnect();
    process.exit(0);
  });
}

await app.listen({ host: config.API_HOST, port: config.API_PORT });
