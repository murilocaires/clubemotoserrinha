import { randomBytes } from "node:crypto";
import { loginSchema, MIN_PASSWORD_LENGTH } from "@clube/contracts";
import { createDatabase } from "@clube/db";
import { saveStaff } from "../src/modules/auth/staff.ts";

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
const db = createDatabase();
const result = await saveStaff(db, { email, name, password });
const account = await db.user.findUnique({ where: { email }, select: { role: true } });
await db.$disconnect();
if (!result) {
  console.error("Este e-mail já é de um cliente. Use outro para a equipe.");
  process.exit(1);
}
console.log(`${result === "reset" ? "Senha redefinida" : "Conta criada"}: ${email}`);
if (account?.role === "ATTENDANT") {
  console.log("Esta pessoa continua atendente. Para mudar, use Equipe, no painel.");
}
console.log(
  chosen ? "Senha: a de ADMIN_PASSWORD." : `Senha (não será mostrada de novo): ${password}`,
);
