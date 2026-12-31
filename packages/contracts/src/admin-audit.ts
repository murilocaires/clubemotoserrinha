import { z } from "zod";

const valuesSchema = z.record(z.string(), z.unknown());

/** GET /admin/audit */
export const listAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const auditEntrySchema = z.object({
  id: z.uuid(),
  userName: z.string(),
  entity: z.enum(["BOOKING", "BIKE_MODEL", "BIKE", "USER"]),
  entityId: z.uuid(),
  action: z.string(),
  /** Código do pedido, nome do modelo, placa ou pessoa. Nulo se já não dá para saber. */
  subject: z.string().nullable(),
  /** Ainda existe, então dá para abrir. */
  exists: z.boolean(),
  before: valuesSchema,
  after: valuesSchema,
  createdAt: z.iso.datetime(),
});
export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const listAuditSchema = z.object({ items: z.array(auditEntrySchema), total: z.int() });
