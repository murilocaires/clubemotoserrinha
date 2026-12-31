import { addDays, todayInBahia } from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BikeGrid } from "@/components/bike-grid";
import { DateSearch } from "@/components/date-search";
import { LoadingMessage } from "@/components/loading-message";
import { PageSection } from "@/components/page-section";
import { Notice } from "@/components/ui/notice";
import { catalog } from "@/content/catalog";
import { listBikeModels } from "@/lib/api";
import { dateErrors, readPeriod } from "@/lib/booking-fields";

export const metadata: Metadata = catalog.seo;

export default async function CatalogPage({ searchParams }: PageProps<"/motos">) {
  // Parâmetro repetido vale pelo primeiro, como na página da moto.
  const params = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([name, value]) => {
      const first = [value].flat()[0];
      return first === undefined ? [] : [[name, first]];
    }),
  );
  const today = todayInBahia();
  const hasSearch = params.has("retirada") || params.has("devolucao");
  const chosen = readPeriod(params);
  const errors = hasSearch ? dateErrors(chosen, today) : {};
  const period = hasSearch && !errors.startDate && !errors.endDate ? chosen : undefined;

  const items = await listBikeModels(period);
  const categories = [...new Set(items.flatMap((bike) => bike.category ?? []))];
  const category = categories.find((name) => name === params.get("categoria"));
  const bikes = category ? items.filter((bike) => bike.category === category) : items;

  const filterHref = (name?: string) => {
    const query = new URLSearchParams({
      ...(period && { retirada: period.startDate, devolucao: period.endDate }),
      ...(name && { categoria: name }),
    });
    return query.size > 0 ? `/motos?${query}` : "/motos";
  };

  return (
    <PageSection>
      <nav aria-label={catalog.breadcrumb.label} className="mb-6 text-text-muted text-xs md:mb-9">
        <Link href="/" className="py-3 hover:underline">
          {catalog.breadcrumb.home}
        </Link>
        {" / "}
        <span aria-current="page">{catalog.breadcrumb.current}</span>
      </nav>
      <p className="eyebrow text-accent">{catalog.eyebrow}</p>
      <h1 className="mt-3.5 text-4xl lg:text-[2.875rem]">{catalog.title}</h1>
      <p className="mt-4 text-text-muted">{catalog.text}</p>

      <div className="my-6 rounded-card bg-surface-soft p-5 md:my-9 md:p-6">
        <DateSearch
          today={today}
          period={hasSearch ? chosen : { startDate: today, endDate: addDays(today, 7) }}
          errors={errors}
          category={category}
          action={catalog.search.actionInCatalog}
        />
      </div>

      <div className="mb-7 items-center justify-between gap-5 md:flex">
        {categories.length > 1 && (
          <nav aria-label={catalog.filter.label} className="flex flex-wrap gap-2">
            {[undefined, ...categories].map((name) => (
              <Link
                key={name ?? ""}
                href={filterHref(name)}
                scroll={false}
                aria-current={name === category ? "true" : undefined}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-4.5 text-sm hover:bg-surface-soft aria-[current]:border-surface-strong aria-[current]:bg-surface-strong aria-[current]:text-text-on-strong"
              >
                {name ?? catalog.filter.all}
              </Link>
            ))}
          </nav>
        )}
        <p role="status" className="text-sm text-text-muted max-md:mt-4">
          {catalog.count(bikes.length)}
        </p>
      </div>

      {bikes.length === 0 ? (
        <Notice title={catalog.empty} />
      ) : (
        // Chave nova a cada busca: sem ela, os totais das datas antigas ficariam na tela.
        <Suspense key={filterHref(category)} fallback={<LoadingMessage text={catalog.loading} />}>
          <BikeGrid bikes={bikes} period={period} category={category} />
        </Suspense>
      )}
    </PageSection>
  );
}
