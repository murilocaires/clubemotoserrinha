import { randomBytes } from "node:crypto";
import { loginSchema } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/modules/auth/password.ts";

const [emailArgument, nameArgument] = process.argv.slice(2);
const email = loginSchema.shape.email.safeParse(emailArgument).data;
const name = nameArgument?.trim();
if (!email || !name) {
  console.error('Uso: pnpm admin:create email@exemplo.com "Nome da pessoa"');
  process.exit(1);
}

const chosen = process.env.ADMIN_PASSWORD;
if (chosen && chosen.length < MIN_PASSWORD_LENGTH) {
  console.error(`ADMIN_PASSWORD precisa de pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  process.exit(1);
}
const password = chosen || randomBytes(15).toString("base64url");
const passwordHash = await hashPassword(password);

const db = createDatabase();
const data = { name, passwordHash, role: "ADMIN", isActive: true } as const;
await db.$transaction([
  db.user.upsert({ where: { email }, create: { email, ...data }, update: data }),
  // Redefinir a senha derruba quem estava dentro (RP-16).
  db.session.deleteMany({ where: { user: { email } } }),
]);
await db.$disconnect();
console.log(`Conta de administrador pronta: ${email}`);
if (!chosen) console.log(`Senha (não será mostrada de novo): ${password}`);
