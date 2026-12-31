import { connection } from "next/server";
import { home } from "@/content/home";
import { listBikeModels } from "@/lib/api";
import { formatCents } from "@/lib/money";

export default async function HomePage() {
  await connection();
  const { items } = await listBikeModels();

  return (
    <>
      <h1 className="max-w-2xl text-balance font-bold text-3xl md:text-5xl">{home.title}</h1>
      <h2 className="mt-10 font-semibold text-xl">{home.bikesTitle}</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-text-muted">{home.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-border border-y">
          {items.map((bike) => (
            <li key={bike.slug} className="flex flex-col gap-3 py-5 md:flex-row md:justify-between">
              <h3 className="font-semibold text-lg">{bike.name}</h3>
              <dl className="grid grid-cols-3 gap-4 md:gap-8">
                <Rate label={home.rates.daily} cents={bike.dailyCents} />
                <Rate label={home.rates.weekly} cents={bike.weeklyCents} />
                <Rate label={home.rates.monthly} cents={bike.monthlyCents} />
              </dl>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Rate({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{formatCents(cents)}</dd>
    </div>
  );
}
