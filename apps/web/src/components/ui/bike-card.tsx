import Link from "next/link";
import type { ReactNode } from "react";
import { type Rate, RateList } from "./rate-list";

type BikeCardProps = {
  href: string;
  name: string;
  rates: Rate[];
  /** Ex.: "Ver datas e total". */
  action: string;
  /** Foto da moto (`next/image` com `fill`). Sem ela, o cartão fica só tipográfico. */
  photo?: ReactNode;
};

/** O cartão inteiro é tocável, com um único link para teclado e leitor de tela. */
export function BikeCard({ href, name, rates, action, photo }: BikeCardProps) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-panel border border-border bg-surface transition-colors duration-150 focus-within:border-text hover:border-text">
      {photo && <div className="relative aspect-[16/10] bg-surface-soft">{photo}</div>}
      <div className="flex flex-1 flex-col gap-4 p-4">
        <h3 className="text-balance font-bold text-2xl tracking-tight">{name}</h3>
        <RateList rates={rates} />
        <Link
          href={href}
          aria-label={`${action}: ${name}`}
          className="mt-auto inline-flex min-h-11 items-center justify-between gap-2 border-border border-t pt-3 font-semibold after:absolute after:inset-0"
        >
          {action}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 fill-none stroke-2 stroke-current"
          >
            <path d="M4 10h12m-5-5 5 5-5 5" />
          </svg>
        </Link>
      </div>
    </article>
  );
}
