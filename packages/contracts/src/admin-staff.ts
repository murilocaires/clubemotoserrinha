import { z } from "zod";
import { emailSchema, staffRoleSchema } from "./auth.ts";
import { personNameSchema } from "./booking.ts";

/** Toda mudança de acesso pede a senha de quem está fazendo (RP-32). */
const ownPassword = z.string().min(1, "Digite a sua senha.").max(200);

export const staffMemberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  isActive: z.boolean(),
  /** A própria pessoa: não muda o acesso dela mesma. */
  isSelf: z.boolean(),
});
export type StaffMember = z.infer<typeof staffMemberSchema>;

/** GET /admin/staff */
export const listStaffSchema = z.object({ items: z.array(staffMemberSchema) });

/** POST /admin/staff */
export const createStaffSchema = z.object({
  name: personNameSchema,
  email: emailSchema,
  role: staffRoleSchema,
  password: ownPassword,
});
export type CreateStaff = z.output<typeof createStaffSchema>;

/** PUT /admin/staff/:id */
export const updateStaffSchema = z.object({
  role: staffRoleSchema,
  isActive: z.boolean(),
  /** O que a tela mostrava: se outra pessoa mudou antes, a api recusa em vez de desfazer. */
  expected: z.object({ role: staffRoleSchema, isActive: z.boolean() }),
  password: ownPassword,
});
export type UpdateStaff = z.output<typeof updateStaffSchema>;

/** POST /admin/staff/:id/link */
export const createStaffLinkSchema = z.object({ password: ownPassword });

/** Link para a pessoa criar a senha: ninguém da loja fica sabendo qual é. */
export const staffLinkSchema = z.object({ token: z.string(), name: z.string() });
export type StaffLink = z.infer<typeof staffLinkSchema>;
