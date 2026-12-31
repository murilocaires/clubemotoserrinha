"use client";

import { formatCalendarDate } from "@clube/contracts";
import { useEffect, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { claimBooking } from "@/lib/panel-client";
import { clearPendingClaim, type PendingClaim, readPendingClaim } from "@/lib/pending-claim";

const text = account.bookings.claim;

/** Oferece ligar à conta o pedido que a pessoa acabou de fazer sem ela (RP-23). */
export function ClaimPending() {
  const { busy, outcome, setOutcome, save } = useSave();
  const [pending, setPending] = useState<PendingClaim | null>(null);

  // Só depois da hidratação: o servidor não conhece o sessionStorage.
  useEffect(() => setPending(readPendingClaim()), []);

  function forget() {
    clearPendingClaim();
    setPending(null);
  }

  function dismiss() {
    forget();
    setOutcome({ tone: "success", message: text.dismissed });
  }

  async function claim({ idempotencyKey }: PendingClaim) {
    const result = await save(() => claimBooking(idempotencyKey), text.done, text.failed);
    if (result?.kind === "done" || result?.kind === "refused") forget();
  }

  return (
    <>
      <OutcomeMessage outcome={outcome} takeFocus={pending === null} />
      {pending && (
        <section aria-label={text.title} className="mb-7">
          <Notice tone="warning" title={text.title}>
            {text.summary(
              pending.receipt.bikeModel.name,
              formatCalendarDate(pending.receipt.startDate),
              formatCalendarDate(pending.receipt.endDate),
            )}
          </Notice>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={() => claim(pending)} pendingLabel={busy ? text.pending : undefined}>
              {text.confirm}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={dismiss}>
              {text.dismiss}
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
