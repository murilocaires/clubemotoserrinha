"use client";

import type { BookingReceipt } from "@clube/contracts";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { readPeriod } from "@/lib/booking-fields";
import { clearReceipt, readReceipt, saveReceipt } from "@/lib/receipt-storage";
import { BookingForm } from "./booking-form";
import { Confirmation } from "./confirmation";

type View =
  | { kind: "form"; focusStart: boolean }
  /** Só o recibo é guardado: o resto existe apenas logo após o envio. */
  | { kind: "confirmed"; receipt: BookingReceipt; phone?: string; idempotencyKey?: string };

type BookingFlowProps = {
  slug: string;
  today: string;
  /** `null` para quem não entrou na conta. */
  account: { name: string; phone: string } | null;
};

export function BookingFlow({ slug, today, account }: BookingFlowProps) {
  const searched = readPeriod(useSearchParams());
  const [period, setPeriod] = useState(searched);
  const [view, setView] = useState<View>({ kind: "form", focusStart: false });

  // Só depois da hidratação: o servidor não conhece o sessionStorage.
  useEffect(() => {
    const receipt = readReceipt(slug);
    if (receipt) setView({ kind: "confirmed", receipt });
  }, [slug]);

  if (view.kind === "confirmed") {
    return (
      <Confirmation
        receipt={view.receipt}
        phone={view.phone}
        idempotencyKey={view.idempotencyKey}
        hasAccount={account !== null}
        onNewRequest={() => {
          clearReceipt(slug);
          // Datas buscadas depois do pedido continuam valendo; as do próprio pedido, não.
          const { startDate, endDate } = view.receipt;
          const isSame = searched.startDate === startDate && searched.endDate === endDate;
          setPeriod(isSame ? { startDate: "", endDate: "" } : searched);
          setView({ kind: "form", focusStart: true });
        }}
      />
    );
  }

  return (
    <BookingForm
      slug={slug}
      today={today}
      initialPeriod={period}
      focusStart={view.focusStart}
      contact={account ?? { name: "", phone: "" }}
      onConfirmed={(receipt, phone, idempotencyKey) => {
        saveReceipt(slug, receipt);
        setView({ kind: "confirmed", receipt, phone, idempotencyKey });
      }}
    />
  );
}
