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
  /** `phone` só existe logo após o envio: ele nunca é guardado. */
  | { kind: "confirmed"; receipt: BookingReceipt; phone?: string };

type BookingFlowProps = { slug: string; today: string };

export function BookingFlow({ slug, today }: BookingFlowProps) {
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
      onConfirmed={(receipt, phone) => {
        saveReceipt(slug, receipt);
        setView({ kind: "confirmed", receipt, phone });
      }}
    />
  );
}
