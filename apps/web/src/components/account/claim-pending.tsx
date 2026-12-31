"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LoadingMessage } from "@/components/loading-message";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { claimBooking } from "@/lib/panel-client";
import { clearPendingClaim, readPendingClaim } from "@/lib/pending-claim";

const text = account.bookings;

/** Liga à conta o pedido que a pessoa acabou de fazer sem ela (RP-23). */
export function ClaimPending() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "failed" | "refused">("idle");

  const claim = useCallback(async () => {
    const key = readPendingClaim();
    if (!key) return;
    setState("sending");
    const result = await claimBooking(key);
    if (result.kind === "unauthenticated") return router.replace("/entrar");
    if (result.kind === "failed") return setState("failed");
    clearPendingClaim();
    setState(result.kind === "done" ? "idle" : "refused");
    if (result.kind === "done") router.refresh();
  }, [router]);

  useEffect(() => {
    void claim();
  }, [claim]);

  if (state === "idle") return null;
  return (
    <div className="mb-7" aria-live="polite">
      {state === "sending" ? (
        <LoadingMessage text={text.claiming} />
      ) : (
        <Notice
          tone="warning"
          title={text.claimFailed.title}
          action={
            state === "failed" && (
              <Button variant="secondary" onClick={claim}>
                {text.claimFailed.retry}
              </Button>
            )
          }
        >
          {text.claimFailed.message}
        </Notice>
      )}
    </div>
  );
}
