import { type AuditEntry, calendarDateSchema, formatCalendarDate } from "@clube/contracts";
import { panel } from "@/content/panel";
import { formatCents } from "./money";

const text = panel.audit;
const statusNames: Record<string, string> = { ...panel.status, ...panel.fleet.status };
const roleNames: Record<string, string> = panel.staff.roles;

function show(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return text.none;
  if (typeof value === "boolean") return value ? text.yes : text.no;
  if (typeof value === "number" && field.endsWith("Cents")) return formatCents(value);
  if (field === "status") return statusNames[String(value)] ?? String(value);
  if (field === "role") return roleNames[String(value)] ?? String(value);
  const date = field.endsWith("Date") && calendarDateSchema.safeParse(value).data;
  return date ? formatCalendarDate(date) : String(value);
}

/** "Alterou modelo Honda CG 160" */
export function describeEntry({ action, entity, subject }: AuditEntry): string {
  const parts = [text.actions[action] ?? text.otherAction, text.entities[entity], subject];
  return parts.filter(Boolean).join(" ");
}

/** Só o que mudou de valor. Em cadastro e exclusão o título já diz tudo. */
export function describeChanges({ action, before, after }: AuditEntry): string[] {
  if (action === "create" || action === "delete") return [];
  return Object.entries(text.fields).flatMap(([field, label]) => {
    if (!(field in after)) return [];
    const [old, next] = [show(field, before[field]), show(field, after[field])];
    if (!(field in before)) return after[field] ? [`${label}: ${next}`] : [];
    return old === next ? [] : [text.change(label, old, next)];
  });
}
