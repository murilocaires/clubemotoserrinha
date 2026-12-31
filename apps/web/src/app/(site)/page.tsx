import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingMessage } from "@/components/loading-message";
import { PageSection } from "@/components/page-section";
import { BikeCard } from "@/components/ui/bike-card";
import { Hero } from "@/components/ui/hero";
import { Notice } from "@/components/ui/notice";
import { home } from "@/content/home";
import { listBikeModels } from "@/lib/api";
import { visibleRates } from "@/lib/rates";

export const metadata: Metadata = {
  title: { absolute: home.seo.title },
  description: home.seo.description,
};

export default function HomePage() {
  return (
    <>
      <Hero title={home.title}>
        <p>{home.intro}</p>
      </Hero>
      <PageSection>
        <h2 className="mb-4 font-bold text-2xl">{home.bikesTitle}</h2>
        <Suspense fallback={<LoadingMessage text={home.loading} />}>
          <BikeList />
        </Suspense>
      </PageSection>
    </>
  );
}

async function BikeList() {
  await connection();
  const { items } = await listBikeModels();
  if (items.length === 0) return <Notice title={home.empty} />;

  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((bike) => (
        <li key={bike.slug}>
          <BikeCard
            href={`/motos/${bike.slug}`}
            name={bike.name}
            rates={visibleRates(bike)}
            action={home.bikeAction}
          />
        </li>
      ))}
    </ul>
  );
}
