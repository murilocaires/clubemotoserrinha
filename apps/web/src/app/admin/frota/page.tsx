import { PAGE_SIZE } from "@clube/contracts";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FleetCard } from "@/components/admin/fleet-card";
import { countPages, Pagination, readPage } from "@/components/common/pagination";
import { Empty } from "@/components/common/panel-box";
import { buttonClass } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { listFleet, requireAdmin } from "@/lib/admin-api";

const text = panel.fleet;
export const metadata: Metadata = { title: text.title };

export default async function FleetPage({ searchParams }: PageProps<"/admin/frota">) {
  await requireAdmin();
  const page = readPage((await searchParams).pagina);
  const { items, total } = await listFleet(page);
  const urlFor = (target: number) => `/admin/frota?pagina=${target}`;
  const pages = countPages({ page, total, size: PAGE_SIZE }, urlFor);

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
          <p className="mt-3 text-sm text-text-muted">{text.text}</p>
        </div>
        <Link href="/admin/frota/nova" className={buttonClass}>
          <Plus aria-hidden="true" className="size-4.5" />
          {text.add}
        </Link>
      </div>
      {items.length > 0 ? (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((model) => (
            <li key={model.id}>
              <FleetCard model={model} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty {...text.empty} />
      )}
      <Pagination page={page} pages={pages} urlFor={urlFor} />
    </>
  );
}
