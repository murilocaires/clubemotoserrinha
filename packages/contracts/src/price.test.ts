import { describe, expect, test } from "vitest";
import { quoteRental, type RateCard } from "./index.ts";

const example: RateCard = { dailyCents: 6000, weeklyCents: 35000, monthlyCents: 120000 };

test.each([
  [5, { months: 0, weeks: 0, dailies: 5, totalCents: 30000 }],
  [6, { months: 0, weeks: 1, dailies: 0, totalCents: 35000 }],
  [8, { months: 0, weeks: 1, dailies: 1, totalCents: 41000 }],
  [24, { months: 1, weeks: 0, dailies: 0, totalCents: 120000 }],
])("CA-2: %i dias", (days, expected) => {
  expect(quoteRental(example, days)).toEqual({ days, ...expected });
});

test("no empate de preço, usa menos pacotes e não oferece mais dias do que o pedido", () => {
  expect(quoteRental({ ...example, weeklyCents: 30000 }, 5)).toMatchObject({
    weeks: 1,
    dailies: 0,
  });
  expect(quoteRental({ ...example, weeklyCents: 6000 }, 1)).toMatchObject({ weeks: 0, dailies: 1 });
});

test("recusa período que não é um número inteiro de dias", () => {
  for (const days of [0, -1, 1.5, Number.NaN]) {
    expect(() => quoteRental(example, days)).toThrow(RangeError);
  }
});

const tables: [string, RateCard][] = [
  ["completa", example],
  ["sem semana", { ...example, weeklyCents: null }],
  ["sem mês", { ...example, monthlyCents: null }],
  ["só diária", { ...example, weeklyCents: null, monthlyCents: null }],
  ["semana mais cara que 7 diárias", { ...example, weeklyCents: 50000 }],
  ["mês mais caro que 5 semanas", { ...example, monthlyCents: 900000 }],
  ["mês mais barato que a diária", { ...example, monthlyCents: 100 }],
  ["valores quebrados", { dailyCents: 8537, weeklyCents: 50001, monthlyCents: 174999 }],
];

describe.each(tables)("tabela %s, de 1 a 365 dias", (_name, rates) => {
  // Mínimo calculado por outro caminho (dia a dia) para conferir a função.
  const minimum = [0];
  const costAt = (day: number) => minimum[Math.max(0, day)] ?? 0;
  for (let day = 1; day <= 365; day++) {
    minimum[day] = Math.min(
      costAt(day - 1) + rates.dailyCents,
      rates.weeklyCents === null ? Number.POSITIVE_INFINITY : costAt(day - 7) + rates.weeklyCents,
      rates.monthlyCents === null
        ? Number.POSITIVE_INFINITY
        : costAt(day - 30) + rates.monthlyCents,
    );
  }
  const quotes = Array.from({ length: 365 }, (_, index) => quoteRental(rates, index + 1));

  test("o total é o menor possível e não passa do valor só em diárias", () => {
    for (const { days, totalCents } of quotes) {
      expect(totalCents, `${days} dias`).toBe(minimum[days]);
      expect(totalCents).toBeLessThanOrEqual(days * rates.dailyCents);
    }
  });

  test("mais dias nunca custam menos", () => {
    const totals = quotes.map((quote) => quote.totalCents);
    expect(totals).toEqual(totals.toSorted((a, b) => a - b));
  });

  test("a composição soma o total, cobre o período e só usa pacote que existe", () => {
    for (const { days, months, weeks, dailies, totalCents } of quotes) {
      const sum =
        months * (rates.monthlyCents ?? 0) +
        weeks * (rates.weeklyCents ?? 0) +
        dailies * rates.dailyCents;
      expect(sum).toBe(totalCents);
      expect(months * 30 + weeks * 7 + dailies).toBeGreaterThanOrEqual(days);
      if (rates.weeklyCents === null) expect(weeks).toBe(0);
      if (rates.monthlyCents === null) expect(months).toBe(0);
    }
  });
});
