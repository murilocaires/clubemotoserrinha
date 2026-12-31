"use client";

import {
  formatCalendarDate,
  type ListCustomers,
  listCustomersSchema,
  PAGE_SIZE,
} from "@clube/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { boxClass, Empty } from "@/components/common/panel-box";
import { LoadingMessage } from "@/components/loading-message";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { panel } from "@/content/panel";
import { formatPhone } from "@/lib/format";
import { searchCustomers } from "@/lib/panel-client";

const text = panel.customers;
type Query = { search: string; page: number; attempt: number };
type Result = { query: Query; list: ListCustomers | null };

/** A busca vai no corpo do pedido: nome e telefone não aparecem no endereço da página. */
export function CustomerSearch() {
  const router = useRouter();
  const [query, setQuery] = useState<Query>({ search: "", page: 1, attempt: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const loading = result?.query !== query;

  const load = useCallback(
    async (current: Query, isCurrent: () => boolean) => {
      const response = await searchCustomers(current.search, current.page);
      if (!isCurrent()) return;
      if (response.kind === "unauthenticated") return router.replace("/entrar");
      const body = response.kind === "done" ? response.body : null;
      setResult({ query: current, list: listCustomersSchema.safeParse(body).data ?? null });
    },
    [router],
  );

  useEffect(() => {
    let current = true;
    void load(query, () => current);
    return () => {
      current = false;
    };
  }, [query, load]);

  const go = (search: string, page: number) =>
    setQuery(({ attempt }) => ({ search, page, attempt: attempt + 1 }));
  /** Leva o foco ao começo da lista: o botão tocado pode sumir ou travar na última página. */
  function turnTo(page: number) {
    summary.current?.focus();
    go(query.search, page);
  }
  const list = result?.list;
  const pages = Math.max(Math.ceil((list?.total ?? 0) / PAGE_SIZE), 1);

  return (
    <>
      <form
        method="post"
        className="mb-5 flex max-w-130 items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          go(String(new FormData(event.currentTarget).get("search") ?? "").trim(), 1);
        }}
      >
        <div className="flex-1">
          <Field
            name="search"
            type="search"
            label={text.search}
            autoComplete="off"
            maxLength={80}
          />
        </div>
        <Button type="submit" variant="secondary">
          {text.action}
        </Button>
      </form>

      <div
        ref={summary}
        tabIndex={-1}
        aria-live="polite"
        className="focus:outline-none mb-3 min-h-6 text-sm text-text-muted"
      >
        {loading ? <LoadingMessage text={text.searching} /> : list && text.found(list.total)}
      </div>

      {!loading && !list && <Notice role="alert" tone="danger" title={text.failed} />}
      {!loading && list?.total === 0 && <Empty {...text.empty} />}
      {list && list.items.length > 0 && (
        <ul
          aria-busy={loading}
          className={`divide-y divide-panel-border aria-busy:opacity-60 ${boxClass}`}
        >
          {list.items.map((customer) => (
            <li
              key={customer.phone}
              className="relative grid gap-x-4 gap-y-1 px-4.5 py-4 text-sm hover:bg-panel-head md:grid-cols-[1.4fr_1fr_1.2fr_1.2fr] md:items-center"
            >
              <Link
                href={`/admin/pedidos/${customer.lastBookingId}`}
                className="wrap-anywhere font-semibold after:absolute after:inset-0"
              >
                {customer.name ?? panel.noContact}
                <span className="sr-only">. {text.open}</span>
              </Link>
              <span className="tabular-nums">{formatPhone(customer.phone)}</span>
              <span>{text.summary(customer.bookings, customer.rentals)}</span>
              <span className="text-text-muted text-xs">
                {text.last(formatCalendarDate(customer.lastStartDate))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav
          aria-label={panel.pagination.label}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          <Button
            variant="secondary"
            disabled={query.page <= 1}
            pendingLabel={loading ? text.searching : undefined}
            onClick={() => turnTo(query.page - 1)}
          >
            {panel.pagination.previous}
          </Button>
          <span className="text-text-muted">{panel.pagination.page(query.page, pages)}</span>
          <Button
            variant="secondary"
            disabled={query.page >= pages}
            pendingLabel={loading ? text.searching : undefined}
            onClick={() => turnTo(query.page + 1)}
          >
            {panel.pagination.next}
          </Button>
        </nav>
      )}
    </>
  );
}
