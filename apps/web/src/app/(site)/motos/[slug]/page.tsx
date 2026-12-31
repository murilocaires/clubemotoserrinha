import { todayInBahia } from "@clube/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/booking/booking-flow";
import { CurrentRates, RatesProvider } from "@/components/booking/rates";
import { PageSection } from "@/components/page-section";
import { Hero } from "@/components/ui/hero";
import { bike as text } from "@/content/bike";
import { getBikeModel } from "@/lib/api";

type Props = PageProps<"/motos/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const bike = await getBikeModel((await params).slug);
  if (!bike) return { title: text.notFound.title };
  return {
    title: { absolute: text.seo.title(bike.name) },
    description: text.seo.description(bike.name),
  };
}

export default async function BikePage({ params }: Props) {
  const bike = await getBikeModel((await params).slug);
  if (!bike) notFound();

  return (
    <RatesProvider initial={bike}>
      <Hero
        title={bike.name}
        back={
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {text.back}
          </Link>
        }
      >
        <CurrentRates />
      </Hero>
      <PageSection>
        <BookingFlow slug={bike.slug} today={todayInBahia()} />
      </PageSection>
    </RatesProvider>
  );
}
