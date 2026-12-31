import { addDays, todayInBahia } from "@clube/contracts";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  MapPin,
  MessageCircle,
  Route,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BikeGrid } from "@/components/bike-grid";
import { DateSearch } from "@/components/date-search";
import { LoadingMessage } from "@/components/loading-message";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { catalog } from "@/content/catalog";
import { home } from "@/content/home";
import { site } from "@/content/site";
import { listBikeModels } from "@/lib/api";

export const metadata: Metadata = {
  title: { absolute: home.seo.title },
  description: home.seo.description,
};

const textLink = "inline-flex min-h-11 items-center gap-3 font-bold text-sm hover:underline";
const FEATURED = 3;

export default async function HomePage() {
  // "Hoje" muda todo dia: a página não pode ficar pronta desde o build.
  await connection();
  const today = todayInBahia();

  return (
    <>
      <Opening />

      <section className="wrap mt-4.5 md:mt-6">
        <div className="rounded-card border border-border bg-surface p-5 shadow-panel md:px-7.5 md:py-6">
          <div className="mb-5 justify-between gap-4 md:flex md:items-center">
            <h2 className="flex items-center gap-2.5 font-bold text-base tracking-normal md:text-lg">
              <CalendarDays aria-hidden="true" className="size-5" />
              {catalog.search.title}
            </h2>
            <p className="text-text-muted text-xs max-md:mt-2 md:text-sm">{catalog.search.text}</p>
          </div>
          <DateSearch
            today={today}
            period={{ startDate: today, endDate: addDays(today, 7) }}
            action={catalog.search.action}
          />
        </div>
      </section>

      <Advantages />

      <section className="wrap py-11 md:py-14 lg:py-20">
        <div className="mb-6 items-end justify-between gap-6 md:mb-8 md:flex">
          <SectionTitle {...home.bikes} />
          <Link href="/motos" className={`shrink-0 max-md:mt-2 ${textLink}`}>
            {home.bikes.all}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <Suspense fallback={<LoadingMessage text={catalog.loading} />}>
          <FeaturedBikes />
        </Suspense>
      </section>

      <Steps />
      <Faq />
      <CallToAction />
    </>
  );
}

async function FeaturedBikes() {
  const { items } = await listBikeModels();
  if (items.length === 0) return <Notice title={catalog.empty} />;
  return <BikeGrid bikes={items.slice(0, FEATURED)} />;
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div>
      <p className="eyebrow text-accent">{eyebrow}</p>
      <h2 className="mt-3.5 text-balance font-bold text-3xl lg:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-sm text-text-muted">{text}</p>}
    </div>
  );
}

function Opening() {
  const text = home.hero;
  return (
    <section className="wrap">
      <div className="grid overflow-hidden rounded-panel bg-surface-strong md:min-h-[29.5rem] md:grid-cols-[1.07fr_1fr] lg:min-h-[35.5rem]">
        <div className="px-6.5 py-8 text-text-on-strong md:py-9 lg:px-12 lg:pt-12 [&_:focus-visible]:outline-action">
          <p className="eyebrow flex items-center gap-2 text-text-on-strong-muted">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-action" />
            {text.eyebrow}
          </p>
          <h1 className="mt-6 font-bold text-[2.75rem] leading-[1.06] md:text-[2.4rem] lg:mt-7 lg:text-[clamp(3rem,4.2vw,3.75rem)]">
            {text.title} <em className="block text-action not-italic">{text.highlight}</em>
          </h1>
          <p className="mt-5 mb-7 max-w-90 text-sm text-text-on-strong-muted leading-relaxed lg:text-[0.9375rem]">
            {text.text}
          </p>
          <Link href="/motos" className={buttonClass}>
            {text.action}
            <ArrowUpRight aria-hidden="true" className="ml-2 size-4.5" />
          </Link>
          <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-text-on-strong-muted text-xs">
            <Check aria-hidden="true" className="size-4 text-action" />
            {text.notes.join("  ·  ")}
          </p>
        </div>
        <div className="relative overflow-hidden max-md:h-70">
          <Image
            src="/images/hero.jpg"
            alt={text.photoAlt}
            fill
            preload
            sizes="(min-width: 48rem) 50vw, 100vw"
            className="object-[50%_58%] object-cover md:object-[50%_53%]"
          />
          <span className="absolute top-4 right-4 rounded-control bg-surface-strong/75 px-2 py-1 text-text-on-strong text-xs">
            {text.photoCredit}
          </span>
          <p className="absolute bottom-5 left-4.5 flex items-center gap-3.5 rounded-control bg-surface/95 px-4.5 py-3.5 text-xs leading-snug lg:bottom-8 lg:left-7 lg:px-5.5 lg:py-4.5 lg:text-sm">
            <Route
              aria-hidden="true"
              className="size-10 rounded-full bg-action-soft p-2 text-surface-strong"
            />
            <span>
              {text.label[0]} <strong className="block">{text.label[1]}</strong>
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Advantages() {
  const items = [
    { ...home.advantages.plan, Icon: Wallet },
    { ...home.advantages.team, Icon: MessageCircle },
    { ...home.advantages.place, Icon: MapPin },
  ];
  return (
    <section className="wrap">
      <ul className="grid gap-5 border-border border-b px-4 py-7 md:grid-cols-3 md:px-0 md:py-9">
        {items.map(({ title, text, Icon }) => (
          <li key={title} className="flex items-center gap-4 md:justify-center">
            <Icon aria-hidden="true" className="size-6 shrink-0 text-accent" />
            <span>
              <strong className="block text-sm">{title}</strong>
              <span className="text-text-muted text-xs">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps() {
  const { items, text, ...title } = home.steps;
  return (
    <section id="como-funciona" className="bg-surface-soft py-11 lg:py-16">
      <div className="wrap">
        <div className="items-end justify-between gap-8 md:flex">
          <SectionTitle {...title} />
          <p className="shrink-0 text-sm text-text-muted leading-relaxed max-md:mt-4">
            {text[0]}
            <br />
            {text[1]}
          </p>
        </div>
        <ol className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 lg:mt-11 lg:gap-9">
          {items.map((step, index) => (
            <li key={step.title}>
              <span className="mb-5 flex items-center justify-between border-border border-b pb-4 text-[1.6875rem] text-accent">
                0{index + 1}
                <ArrowRight aria-hidden="true" className="size-4.5" />
              </span>
              <h3 className="font-bold text-base tracking-tight">{step.title}</h3>
              <p className="mt-3 text-text-muted text-xs leading-relaxed lg:text-sm">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Faq() {
  const { items, contact, ...title } = home.faq;
  return (
    <section
      id="duvidas"
      className="wrap grid gap-8 py-11 md:grid-cols-[0.8fr_1.2fr] md:py-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20 lg:py-20"
    >
      <div className="max-w-76">
        <SectionTitle {...title} />
        <a href={site.instagramUrl} target="_blank" rel="noreferrer" className={`mt-5 ${textLink}`}>
          {contact}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      </div>
      <div>
        {items.map((item) => (
          <details key={item.question} className="group border-border border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5.5 font-bold text-sm lg:text-[0.9375rem] [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="pb-5.5 text-sm text-text-muted leading-relaxed">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function CallToAction() {
  const text = home.cta;
  return (
    <section className="wrap pb-11 lg:pb-19">
      <div className="items-center justify-between gap-10 rounded-card bg-surface-strong px-6.5 py-8 text-text-on-strong md:flex md:p-9 lg:px-12 lg:py-11 [&_:focus-visible]:outline-action">
        <div>
          <p className="eyebrow text-text-on-strong-muted">{text.eyebrow}</p>
          <h2 className="mt-4 text-[2rem] lg:text-4xl">
            {text.title[0]}
            <br />
            {text.title[1]}
          </h2>
        </div>
        <div className="max-md:mt-6">
          <p className="mb-5 text-sm text-text-on-strong-muted">{text.text}</p>
          <Link href="/motos" className={buttonClass}>
            {text.action}
            <ArrowUpRight aria-hidden="true" className="ml-2 size-4.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
