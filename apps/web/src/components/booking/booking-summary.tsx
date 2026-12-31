import { DAYS_PER_MONTH, DAYS_PER_WEEK, type RentalQuote } from "@clube/contracts";

import type { Ref } from "react";
import { CatalogLink } from "@/components/catalog-link";
import { Availability } from "@/components/ui/availability";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PriceSummary } from "@/components/ui/price-summary";
import { bike } from "@/content/bike";
import { formatCents } from "@/lib/money";

export type SummaryState =
  | { kind: "noDates" }
  | { kind: "checking"; quote: RentalQuote }
  | { kind: "available"; quote: RentalQuote }
  | { kind: "unavailable"; onSubmit: boolean }
  | { kind: "failed" };

type BookingSummaryProps = {
  state: SummaryState;
  onRetry: () => void;
  ref: Ref<HTMLDivElement>;
};

/** Responde pelas datas: preço e disponibilidade. A região existe desde o início para ser anunciada. */
export function BookingSummary({ state, onRetry, ref }: BookingSummaryProps) {
  return (
    <div ref={ref} tabIndex={-1} aria-live="polite" className="min-h-26 focus:outline-none">
      <SummaryContent state={state} onRetry={onRetry} />
    </div>
  );
}

function SummaryContent({ state, onRetry }: Omit<BookingSummaryProps, "ref">) {
  const text = bike.summary;
  switch (state.kind) {
    case "noDates":
      return <PriceSummary label={text.label} detail={text.noDates} />;
    case "failed":
      return (
        <Notice
          tone="danger"
          title={bike.checkError.title}
          action={
            <Button variant="secondary" onClick={onRetry}>
              {bike.checkError.retry}
            </Button>
          }
        >
          {bike.checkError.message}
        </Notice>
      );
    case "unavailable": {
      const notice = state.onSubmit ? bike.unavailableOnSubmit : bike.unavailable;
      return (
        <Notice
          tone="warning"
          title={notice.title}
          action={<CatalogLink className={buttonVariants.secondary}>{notice.action}</CatalogLink>}
        >
          {notice.message}
        </Notice>
      );
    }
    default: {
      const { quote } = state;
      const paidDays = quote.months * DAYS_PER_MONTH + quote.weeks * DAYS_PER_WEEK + quote.dailies;
      return (
        <>
          <PriceSummary
            label={text.labelForDays(quote.days)}
            total={formatCents(quote.totalCents)}
            detail={text.composition(quote)}
          />
          {paidDays > quote.days && (
            <p className="mt-2 text-text-muted text-xs">{text.coverageNote}</p>
          )}
          <p className="mt-3 text-text-muted text-xs">
            {state.kind === "checking" ? (
              text.checking
            ) : (
              <Availability>{text.available}</Availability>
            )}
          </p>
        </>
      );
    }
  }
}
