import { z } from "zod";

export const userRoleSchema = z.enum(["ADMIN", "CUSTOMER"]);
export type UserRole = z.infer<typeof userRoleSchema>;

/** POST /auth/login. A senha não tem regra de formato aqui: errada é errada. */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Digite um e-mail válido.")),
  password: z.string().min(1, "Digite sua senha.").max(200),
});
export type Login = z.output<typeof loginSchema>;

export const MIN_PASSWORD_LENGTH = 12;

/** POST /auth/password */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Digite a senha atual.").max(200),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
    .max(200),
});
export type ChangePassword = z.output<typeof changePasswordSchema>;

/** Resposta de POST /auth/login e GET /auth/me. */
export const sessionUserSchema = z.object({
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
});
export type SessionUser = z.infer<typeof sessionUserSchema>;
