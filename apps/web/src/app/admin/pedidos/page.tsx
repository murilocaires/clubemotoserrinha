import { type BookingStatus, PAGE_SIZE } from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingList } from "@/components/admin/booking-list";
import { Empty } from "@/components/admin/panel-box";
import { buttonVariants } from "@/components/ui/button";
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
  const page = Math.min(Math.max(Math.trunc(Number(pagina)) || 1, 1), 10_000);
  const { items, total } = await listBookings({ ...(filter && { status: filter.status }), page });
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  const tabs = [
    { slug: undefined, label: text.all },
    ...FILTERS.map(({ slug, status }) => ({ slug, label: panel.status[status] })),
  ];

  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 text-sm text-text-muted">{text.text}</p>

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

      {(pages > 1 || page > pages) && (
        <nav
          aria-label={text.pages}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          {page > 1 ? (
            <Link
              href={listUrl(filter?.slug, Math.min(page - 1, pages))}
              className={buttonVariants.secondary}
            >
              {text.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-text-muted">{text.page(page, pages)}</span>
          {page < pages ? (
            <Link href={listUrl(filter?.slug, page + 1)} className={buttonVariants.secondary}>
              {text.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
