import { todayInBahia } from "@clube/contracts";
import { ArrowLeft, CalendarDays, MapPin, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/booking/booking-flow";
import { CurrentRates, RatesProvider } from "@/components/booking/rates";
import { CatalogLink } from "@/components/catalog-link";
import { PageSection } from "@/components/page-section";
import { BikePhoto } from "@/components/ui/bike-photo";
import { bike as text } from "@/content/bike";
import { findAccount } from "@/lib/account-api";
import { getBikeModel } from "@/lib/api";
import { formatPhone } from "@/lib/format";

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
  const [bike, account] = await Promise.all([getBikeModel((await params).slug), findAccount()]);
  if (!bike) notFound();
  const contact = account && { name: account.name, phone: formatPhone(account.phone) };

  const icons = [CalendarDays, MapPin, MessageCircle];

  return (
    <PageSection>
      <CatalogLink className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm text-text-muted hover:underline md:mb-6">
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        {text.back}
      </CatalogLink>
      <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr] lg:gap-15">
        <div className="contents md:block">
          <div className="h-75 overflow-hidden rounded-panel lg:h-100">
            <BikePhoto
              src={bike.imageUrl}
              alt={bike.name}
              category={bike.category}
              caption={text.photo}
              sizes="(min-width: 64rem) 42rem, (min-width: 48rem) 50vw, 100vw"
              priority
            />
          </div>
          <section className="max-md:order-last">
            <h2 className="font-bold text-2xl md:mt-7 lg:text-[1.75rem]">{text.intro.title}</h2>
            <p className="mt-4 text-sm text-text-muted leading-relaxed">{text.intro.text}</p>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs">
              {text.intro.benefits.map((benefit, index) => {
                const Icon = icons[index] ?? CalendarDays;
                return (
                  <li key={benefit} className="flex items-center gap-2">
                    <Icon aria-hidden="true" className="size-4" />
                    {benefit}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
        <RatesProvider initial={bike}>
          <div className="self-start rounded-panel border border-border p-5 shadow-panel sm:p-7.5">
            <p className="eyebrow text-accent">{text.dates.title}</p>
            <h1 className="mt-3 mb-5 text-[2rem]">{bike.name}</h1>
            <CurrentRates />
            <BookingFlow slug={bike.slug} today={todayInBahia()} account={contact} />
          </div>
        </RatesProvider>
      </div>
    </PageSection>
  );
}
