"use client";

import type { RateCard } from "@clube/contracts";
import { createContext, type ReactNode, use, useState } from "react";
import { RateList } from "@/components/ui/rate-list";
import { visibleRates } from "@/lib/rates";

const RatesContext = createContext<[RateCard, (rates: RateCard) => void] | null>(null);

/** Preços em uso na página: se mudarem no envio, a faixa e o resumo mudam juntos. */
export function RatesProvider({ initial, children }: { initial: RateCard; children: ReactNode }) {
  return <RatesContext value={useState(initial)}>{children}</RatesContext>;
}

export function useRates() {
  const context = use(RatesContext);
  if (!context) throw new Error("useRates precisa de RatesProvider.");
  return context;
}

export function CurrentRates() {
  const [rates] = useRates();
  return <RateList onStrong rates={visibleRates(rates)} />;
}
