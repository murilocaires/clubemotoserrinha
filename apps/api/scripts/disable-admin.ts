import { createDatabase } from "@clube/db";
import { disableStaff } from "../src/modules/auth/staff.ts";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Uso: pnpm admin:disable email@exemplo.com");
  process.exit(1);
}
const db = createDatabase();
const disabled = await disableStaff(db, email);
await db.$disconnect();
if (!disabled) {
  console.error("Nenhuma conta ativa da equipe com este e-mail.");
  process.exit(1);
}
console.log(`Acesso retirado: ${email}`);
