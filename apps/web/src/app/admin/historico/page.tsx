import { type AuditEntry, PAGE_SIZE } from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { countPages, Pagination, readPage } from "@/components/common/pagination";
import { boxClass, Empty } from "@/components/common/panel-box";
import { panel } from "@/content/panel";
import { listAudit, requireAdmin } from "@/lib/admin-api";
import { describeChanges, describeEntry } from "@/lib/audit";
import { formatMoment } from "@/lib/format";

const text = panel.audit;
export const metadata: Metadata = { title: text.title };

/** Podem vir de comando no servidor. Feitos pela tela, trazem o papel da pessoa. */
const SERVER_ACTIONS = new Set(["staffSave", "staffDisable"]);

/** Para onde a linha leva. A placa e a pessoa não têm página própria. */
function entryUrl({ entity, entityId, exists }: AuditEntry): string | null {
  if (!exists || entity === "BIKE" || entity === "USER") return null;
  return entity === "BOOKING" ? `/admin/pedidos/${entityId}` : `/admin/frota/${entityId}`;
}

export default async function AuditPage({ searchParams }: PageProps<"/admin/historico">) {
  await requireAdmin();
  const page = readPage((await searchParams).pagina);
  const { items, total } = await listAudit(page);
  const urlFor = (target: number) => `/admin/historico?pagina=${target}`;
  const pages = countPages({ page, total, size: PAGE_SIZE }, urlFor);

  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>
      {items.length > 0 ? (
        <ol className={`divide-y divide-panel-border ${boxClass}`}>
          {items.map((entry) => {
            const url = entryUrl(entry);
            const title = describeEntry(entry);
            return (
              <li key={entry.id} className="px-4.5 py-4 text-sm">
                <p className="wrap-anywhere font-semibold">
                  {url ? (
                    <Link href={url} className="underline-offset-3 hover:underline">
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </p>
                {describeChanges(entry).map((change) => (
                  <p key={change} className="wrap-anywhere mt-1 tabular-nums">
                    {change}
                  </p>
                ))}
                <p className="mt-1 text-text-muted text-xs">
                  {panel.booking.by(
                    SERVER_ACTIONS.has(entry.action) && !entry.after.role
                      ? text.server
                      : entry.userName,
                    formatMoment(entry.createdAt),
                  )}
                </p>
              </li>
            );
          })}
        </ol>
      ) : (
        <Empty {...text.empty} />
      )}
      <Pagination page={page} pages={pages} urlFor={urlFor} />
    </>
  );
}
