import { z } from "zod";

const cents = z.int().positive();

/** Semana e mês são opcionais (RP-02): `null` quer dizer que a moto não tem esse pacote. */
export const rateCardSchema = z.object({
  dailyCents: cents,
  weeklyCents: cents.nullable(),
  monthlyCents: cents.nullable(),
});
export type RateCard = z.infer<typeof rateCardSchema>;

export interface RentalQuote {
  days: number;
  /** Quantidade de cada pacote na composição. */
  months: number;
  weeks: number;
  dailies: number;
  totalCents: number;
}

export const DAYS_PER_WEEK = 7;
export const DAYS_PER_MONTH = 30;

/**
 * Combinação mais barata de pacotes que cobre os dias pedidos (RP-02).
 * Em empate de preço, vence a de menos pacotes e, depois, a que menos passa dos dias pedidos.
 */
export function quoteRental(rates: RateCard, days: number): RentalQuote {
  if (!Number.isInteger(days) || days < 1)
    throw new RangeError("O período precisa ter 1 dia ou mais.");
  const { dailyCents, weeklyCents, monthlyCents } = rates;
  let best: RentalQuote = {
    days,
    months: 0,
    weeks: 0,
    dailies: days,
    totalCents: days * dailyCents,
  };

  const maxMonths = monthlyCents === null ? 0 : Math.ceil(days / DAYS_PER_MONTH);
  for (let months = 0; months <= maxMonths; months++) {
    const afterMonths = Math.max(0, days - months * DAYS_PER_MONTH);
    const maxWeeks = weeklyCents === null ? 0 : Math.ceil(afterMonths / DAYS_PER_WEEK);
    for (let weeks = 0; weeks <= maxWeeks; weeks++) {
      const dailies = Math.max(0, afterMonths - weeks * DAYS_PER_WEEK);
      const totalCents =
        months * (monthlyCents ?? 0) + weeks * (weeklyCents ?? 0) + dailies * dailyCents;
      const option = { days, months, weeks, dailies, totalCents };
      if (isBetter(option, best)) best = option;
    }
  }
  return best;
}

function isBetter(a: RentalQuote, b: RentalQuote): boolean {
  const difference =
    a.totalCents - b.totalCents || countPackages(a) - countPackages(b) || coverage(a) - coverage(b);
  return difference < 0;
}

const countPackages = (quote: RentalQuote) => quote.months + quote.weeks + quote.dailies;

const coverage = (quote: RentalQuote) =>
  quote.months * DAYS_PER_MONTH + quote.weeks * DAYS_PER_WEEK + quote.dailies;
