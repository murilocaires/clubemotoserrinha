import { type BookingStatus, PAGE_SIZE } from "@clube/contracts";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingList } from "@/components/admin/booking-list";
import { countPages, Pagination, readPage } from "@/components/common/pagination";
import { Empty } from "@/components/common/panel-box";
import { buttonClass } from "@/components/ui/button";
import { panel } from "@/content/panel";
import { listBookings } from "@/lib/admin-api";

const text = panel.bookings;
export const metadata: Metadata = { title: text.title };

const FILTERS: { slug: string; status: BookingStatus }[] = [
  { slug: "pendentes", status: "PENDING" },
  { slug: "confirmadas", status: "CONFIRMED" },
  { slug: "em-andamento", status: "ACTIVE" },
  { slug: "concluidas", status: "COMPLETED" },
  { slug: "recusadas", status: "DECLINED" },
  { slug: "canceladas", status: "CANCELLED" },
];

function listUrl(slug: string | undefined, page = 1): string {
  const query = new URLSearchParams();
  if (slug) query.set("situacao", slug);
  if (page > 1) query.set("pagina", String(page));
  return `/admin/pedidos${query.size > 0 ? `?${query}` : ""}`;
}

export default async function BookingsPage({ searchParams }: PageProps<"/admin/pedidos">) {
  const { situacao, pagina } = await searchParams;
  const filter = FILTERS.find(({ slug }) => slug === situacao);
  const page = readPage(pagina);
  const { items, total } = await listBookings({ ...(filter && { status: filter.status }), page });
  const urlFor = (target: number) => listUrl(filter?.slug, target);
  const pages = countPages({ page, total, size: PAGE_SIZE }, urlFor);

  const tabs = [
    { slug: undefined, label: text.all },
    ...FILTERS.map(({ slug, status }) => ({ slug, label: panel.status[status] })),
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div>
          <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
          <p className="mt-3 text-sm text-text-muted">{text.text}</p>
        </div>
        <Link href="/admin/pedidos/novo" className={buttonClass}>
          <Plus aria-hidden="true" className="size-4.5" />
          {text.add}
        </Link>
      </div>

      <nav aria-label={text.filter} className="mt-6 mb-5.5">
        <ul className="flex flex-wrap gap-2">
          {tabs.map(({ slug, label }) => (
            <li key={label}>
              <Link
                href={listUrl(slug)}
                aria-current={slug === filter?.slug ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-control border border-panel-border bg-surface px-3.5 text-xs hover:bg-action-soft aria-[current=page]:border-surface-strong aria-[current=page]:bg-surface-strong aria-[current=page]:text-text-on-strong"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {items.length > 0 ? <BookingList bookings={items} /> : <Empty {...text.empty} />}

      <Pagination page={page} pages={pages} urlFor={urlFor} />
    </>
  );
}
