import { randomBytes } from "node:crypto";
import { loginSchema, MIN_PASSWORD_LENGTH } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { hashPassword } from "../src/modules/auth/password.ts";

const [emailArgument, nameArgument] = process.argv.slice(2);
const email = loginSchema.shape.email.safeParse(emailArgument).data;
const name = nameArgument?.trim();
if (!email || !name) {
  console.error('Uso: pnpm admin:create email@exemplo.com "Nome da pessoa"');
  process.exit(1);
}

const chosen = process.env.ADMIN_PASSWORD;
if (chosen && (chosen.length < MIN_PASSWORD_LENGTH.ADMIN || chosen.length > 200)) {
  console.error(`ADMIN_PASSWORD precisa ter de ${MIN_PASSWORD_LENGTH.ADMIN} a 200 caracteres.`);
  process.exit(1);
}
const password = chosen || randomBytes(15).toString("base64url");
const passwordHash = await hashPassword(password);

const db = createDatabase();
const existing = await db.user.findUnique({ where: { email }, select: { role: true } });
if (existing?.role === "CUSTOMER") {
  console.error("Este e-mail já é de um cliente. Use outro para a equipe.");
  await db.$disconnect();
  process.exit(1);
}
const data = { name, passwordHash, role: "ADMIN", isActive: true } as const;
await db.$transaction([
  db.user.upsert({ where: { email }, create: { email, ...data }, update: data }),
  // Redefinir a senha derruba quem estava dentro (RP-16).
  db.session.deleteMany({ where: { user: { email } } }),
]);
await db.$disconnect();
console.log(`${existing ? "Senha redefinida" : "Conta criada"}: ${email}`);
console.log(
  chosen ? "Senha: a de ADMIN_PASSWORD." : `Senha (não será mostrada de novo): ${password}`,
);
