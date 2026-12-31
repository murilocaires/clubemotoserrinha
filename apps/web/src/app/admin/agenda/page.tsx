import {
  AGENDA_DAYS,
  AGENDA_PAGE_SIZE,
  addDays,
  agendaDateSchema,
  todayInBahia,
} from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { AgendaTable } from "@/components/admin/agenda-table";
import { countPages, Pagination, readPage } from "@/components/common/pagination";
import { Empty } from "@/components/common/panel-box";
import { buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { getAgenda } from "@/lib/admin-api";

const text = panel.agenda;
export const metadata: Metadata = { title: text.title };

export default async function AgendaPage({ searchParams }: PageProps<"/admin/agenda">) {
  const { inicio, pagina } = await searchParams;
  const today = todayInBahia();
  const startDate = agendaDateSchema.safeParse(inicio).data ?? today;
  const page = readPage(pagina, 1000);
  const { items, total } = await getAgenda(startDate, page);
  const urlFor = (start: string, target = 1) =>
    `/admin/agenda?inicio=${start}${target > 1 ? `&pagina=${target}` : ""}`;

  const pages = countPages({ page, total, size: AGENDA_PAGE_SIZE }, (target) =>
    urlFor(startDate, target),
  );

  return (
    <>
      <h1 className="font-semibold text-[1.8125rem]">{text.title}</h1>
      <p className="mt-3 mb-6 text-sm text-text-muted">{text.text}</p>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <form className="flex items-end gap-3">
          <Field
            // A mesma tela mostra outra data: o campo recomeça com ela.
            key={startDate}
            type="date"
            name="inicio"
            label={text.startLabel}
            defaultValue={startDate}
            required
          />
          <button type="submit" className={buttonVariants.secondary}>
            {text.show}
          </button>
        </form>
        <nav aria-label={text.title} className="flex flex-wrap gap-2">
          {agendaDateSchema.safeParse(addDays(startDate, -AGENDA_DAYS)).success && (
            <Link
              href={urlFor(addDays(startDate, -AGENDA_DAYS))}
              className={`px-3! md:px-6! ${buttonVariants.secondary}`}
            >
              {text.previous}
            </Link>
          )}
          <Link href="/admin/agenda" className={`px-3! md:px-6! ${buttonVariants.secondary}`}>
            {text.today}
          </Link>
          {agendaDateSchema.safeParse(addDays(startDate, AGENDA_DAYS)).success && (
            <Link
              href={urlFor(addDays(startDate, AGENDA_DAYS))}
              className={`px-3! md:px-6! ${buttonVariants.secondary}`}
            >
              {text.next}
            </Link>
          )}
        </nav>
      </div>

      {items.length > 0 ? (
        <AgendaTable bikes={items} startDate={startDate} today={today} />
      ) : (
        <Empty {...text.empty} />
      )}
      <Pagination page={page} pages={pages} urlFor={(target) => urlFor(startDate, target)} />
    </>
  );
}
