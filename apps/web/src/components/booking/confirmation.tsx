import { type BookingReceipt, formatCalendarDate } from "@clube/contracts";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DataList } from "@/components/ui/data-list";
import { Notice } from "@/components/ui/notice";
import { bike } from "@/content/bike";
import { formatCents } from "@/lib/money";

const text = bike.confirmation;

type ConfirmationProps = {
  receipt: BookingReceipt;
  /** Como a pessoa digitou. Ausente em pedido retomado. */
  phone?: string | undefined;
  onNewRequest: () => void;
};

export function Confirmation({ receipt, phone, onNewRequest }: ConfirmationProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const isNew = phone !== undefined;
  const notice = isNew ? text.pending : text.resumed;

  useEffect(() => {
    if (!isNew) return;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView();
  }, [isNew]);

  return (
    <div className="max-w-xl space-y-6">
      <h2 ref={title} tabIndex={-1} className="scroll-mt-6 font-bold text-2xl focus:outline-none">
        {text.title}
      </h2>
      <div>
        <p className="text-text-muted">{text.codeLabel}</p>
        <p className="font-bold text-3xl tabular-nums tracking-wider">{receipt.code}</p>
        <p className="mt-1 text-sm text-text-muted">{text.codeHelp}</p>
      </div>
      <Notice tone="warning" title={notice.title}>
        {notice.message}
      </Notice>
      <DataList
        items={[
          { label: text.fields.bike, value: receipt.bikeModel.name },
          { label: text.fields.start, value: formatCalendarDate(receipt.startDate) },
          { label: text.fields.end, value: formatCalendarDate(receipt.endDate) },
          { label: text.fields.total, value: formatCents(receipt.totalCents) },
          ...(isNew ? [{ label: text.fields.phone, value: phone }] : []),
        ]}
      />
      <Button variant="secondary" block onClick={onNewRequest}>
        {text.newRequest}
      </Button>
    </div>
  );
}
