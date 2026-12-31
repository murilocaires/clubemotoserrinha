import { type BikeModel, countDays, quoteRental, type RentalPeriod } from "@clube/contracts";
import { BikeCard } from "@/components/ui/bike-card";
import { catalog } from "@/content/catalog";
import { checkAvailability } from "@/lib/api";
import { formatCents } from "@/lib/money";

type BikeGridProps = {
  bikes: BikeModel[];
  period?: RentalPeriod | undefined;
  category?: string | undefined;
};

/** Com datas, cada cartão já traz o total e se há moto livre. */
export async function BikeGrid({ bikes, period, category }: BikeGridProps) {
  const days = period ? countDays(period) : 0;
  const results = period
    ? await Promise.all(bikes.map((bike) => checkAvailability(bike.slug, period)))
    : [];
  const query = new URLSearchParams({
    ...(period && { retirada: period.startDate, devolucao: period.endDate }),
    ...(category && { categoria: category }),
  }).toString();

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {bikes.map((bike, index) => (
          <li key={bike.slug}>
            <BikeCard
              bike={bike}
              href={`/motos/${bike.slug}${query && `?${query}`}`}
              result={
                period && {
                  available: results[index] ?? null,
                  label: catalog.card.total(days),
                  total: formatCents(quoteRental(bike, days).totalCents),
                }
              }
            />
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-text-muted text-xs">{catalog.note}</p>
    </>
  );
}
