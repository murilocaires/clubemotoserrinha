import { DAYS_PER_MONTH, DAYS_PER_WEEK, type RentalQuote } from "@clube/contracts";
import Link from "next/link";
import type { Ref } from "react";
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
    <div
      ref={ref}
      tabIndex={-1}
      aria-live="polite"
      className="min-h-40 focus:outline-none md:sticky md:top-6 md:row-span-2 md:self-start"
    >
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
          action={
            <Link href="/" className={buttonVariants.secondary}>
              {notice.action}
            </Link>
          }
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
            <p className="mt-2 text-sm text-text-muted">{text.coverageNote}</p>
          )}
          <p className="mt-2 font-medium text-sm">
            {state.kind === "checking" ? text.checking : text.available}
          </p>
        </>
      );
    }
  }
}
