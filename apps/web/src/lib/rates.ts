import type { RateCard } from "@clube/contracts";
import type { Rate } from "@/components/ui/rate-list";
import { home } from "@/content/home";
import { formatCents } from "./money";

/** Preços prontos para a tela. Pacote que a moto não tem fica de fora. */
export const visibleRates = ({ dailyCents, weeklyCents, monthlyCents }: RateCard): Rate[] =>
  [
    { label: home.rates.daily, cents: dailyCents },
    { label: home.rates.weekly, cents: weeklyCents },
    { label: home.rates.monthly, cents: monthlyCents },
  ].flatMap(({ label, cents }) => (cents === null ? [] : { label, value: formatCents(cents) }));
