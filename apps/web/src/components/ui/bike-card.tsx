import type { BikeModel } from "@clube/contracts";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Availability } from "@/components/ui/availability";
import { BikePhoto } from "@/components/ui/bike-photo";
import { RateList } from "@/components/ui/rate-list";
import { catalog } from "@/content/catalog";
import { visibleRates } from "@/lib/rates";

const text = catalog.card;

type BikeCardProps = {
  bike: BikeModel;
  href: string;
  /** Resposta para as datas escolhidas. Sem datas, o cartão convida a consultar. */
  result?: { available: boolean | null; label: string; total: string } | undefined;
};

/** O cartão inteiro é tocável, com um único link para teclado e leitor de tela. */
export function BikeCard({ bike, href, result }: BikeCardProps) {
  const known = result?.available ?? null;
  const status = known === null ? text.askDates : known ? text.available : text.unavailable;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface transition duration-200 focus-within:border-text hover:shadow-lift motion-safe:hover:-translate-y-0.5">
      <div className="h-60">
        <BikePhoto
          src={bike.imageUrl}
          alt={bike.name}
          category={bike.category}
          caption={text.photoCredit}
          sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
        />
      </div>
      <div className="flex flex-1 flex-col p-5.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h3 className="font-bold text-xl">{bike.name}</h3>
          <Availability unavailable={known === false}>{status}</Availability>
        </div>
        {bike.tagline && <p className="mt-2 text-text-muted text-xs">{bike.tagline}</p>}
        <div className="mt-auto pt-5">
          <RateList rates={visibleRates(bike)} />
        </div>
        {result && (
          <p className="mt-4 flex items-baseline justify-between text-sm">
            <span className="text-text-muted">{result.label}</span>
            <strong className="text-lg tabular-nums">{result.total}</strong>
          </p>
        )}
        <Link
          href={href}
          aria-label={`${text.action}: ${bike.name}`}
          className="mt-5 flex min-h-12 items-center justify-between rounded-control bg-action-soft px-4.5 font-bold text-action-text text-sm transition-colors after:absolute after:inset-0 hover:bg-action-soft-hover"
        >
          {text.action}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  );
}
