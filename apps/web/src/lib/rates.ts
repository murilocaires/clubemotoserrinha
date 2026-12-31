import type { RateCard } from "@clube/contracts";
import type { Rate } from "@/components/ui/rate-list";
import { catalog } from "@/content/catalog";
import { formatCents } from "./money";

/** Preços prontos para a tela. Pacote que a moto não tem fica de fora. */
export const visibleRates = ({ dailyCents, weeklyCents, monthlyCents }: RateCard): Rate[] =>
  [
    { label: catalog.rates.daily, cents: dailyCents },
    { label: catalog.rates.weekly, cents: weeklyCents },
    { label: catalog.rates.monthly, cents: monthlyCents },
  ].flatMap(({ label, cents }) => (cents === null ? [] : { label, value: formatCents(cents) }));
