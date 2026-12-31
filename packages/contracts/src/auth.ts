import { z } from "zod";
import { mobilePhoneSchema, personNameSchema } from "./booking.ts";

export const userRoleSchema = z.enum(["ADMIN", "ATTENDANT", "CUSTOMER"]);
export type UserRole = z.infer<typeof userRoleSchema>;

/** Quem trabalha na loja. O atendente não mexe em frota, preços, equipe nem histórico (RP-32). */
export const staffRoleSchema = userRoleSchema.exclude(["CUSTOMER"]);
export type StaffRole = z.infer<typeof staffRoleSchema>;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("Digite um e-mail válido."));

/** POST /auth/login. A senha não tem regra de formato aqui: errada é errada. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Digite sua senha.").max(200),
});
export type Login = z.output<typeof loginSchema>;

/** A equipe vê os dados de todos os clientes, então a senha dela é mais longa. */
export const MIN_PASSWORD_LENGTH: Record<UserRole, number> = {
  ADMIN: 12,
  ATTENDANT: 12,
  CUSTOMER: 8,
};
export const passwordTooShort = (role: UserRole) =>
  `Use pelo menos ${MIN_PASSWORD_LENGTH[role]} caracteres.`;

/** As primeiras que alguém tentaria. */
const OBVIOUS_PASSWORD = /^(?:(.)\1+|0?123456789?0?|(?:abc|senha|password|qwerty|clube)[\d@!]*)$/i;

const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH.CUSTOMER, passwordTooShort("CUSTOMER"))
  .max(200)
  .refine((password) => !OBVIOUS_PASSWORD.test(password), "Escolha uma senha mais difícil.");

/** POST /auth/password */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Digite a senha atual.").max(200),
  /** O mínimo da equipe, maior, a api confere pelo papel da conta. */
  newPassword: newPasswordSchema,
});
export type ChangePassword = z.output<typeof changePasswordSchema>;

/** POST /auth/register */
export const registerSchema = z.object({
  name: personNameSchema,
  phone: mobilePhoneSchema,
  email: emailSchema,
  password: newPasswordSchema,
});
export type Register = z.output<typeof registerSchema>;

/** POST /auth/reset-password: o código vem do link que a equipe enviou (RP-25, RP-32). */
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(100),
  password: newPasswordSchema,
});
export type ResetPassword = z.output<typeof resetPasswordSchema>;

/** POST /admin/password-link: a conta ligada a um pedido, ou a do e-mail informado pelo cliente. */
export const createPasswordLinkSchema = z.union([
  z.object({ bookingId: z.uuid() }),
  z.object({ email: emailSchema }),
]);
export type CreatePasswordLink = z.output<typeof createPasswordLinkSchema>;

/** Resposta de POST /admin/password-link */
export const passwordLinkSchema = z.object({
  token: z.string(),
  name: z.string(),
  /** WhatsApp da conta, que pode não ser o do pedido. */
  phone: z.string(),
});

/** Resposta de POST /auth/login e GET /auth/me. */
export const sessionUserSchema = z.object({
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
});
export type SessionUser = z.infer<typeof sessionUserSchema>;
