"use client";

import { useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { account } from "@/content/account";
import { cancelMyBooking } from "@/lib/panel-client";

const text = account.booking;

/** Fica na tela depois de cancelar, só com o aviso do resultado. */
export function CancelBooking({ id, canCancel }: { id: string; canCancel: boolean }) {
  const { busy, outcome, save } = useSave();
  const [asking, setAsking] = useState(false);
  const [wentBack, setWentBack] = useState(false);

  async function cancel() {
    await save(() => cancelMyBooking(id), text.cancelled, text.failed);
    setWentBack(false);
    setAsking(false);
  }

  return (
    <div className="mt-5 [&:not(:has(button,p))]:hidden">
      <OutcomeMessage outcome={outcome} takeFocus />
      {canCancel &&
        (asking ? (
          <>
            <p className="mb-3 font-medium text-sm">{text.cancelQuestion}</p>
            <div className="flex flex-wrap gap-3">
              <Button autoFocus onClick={cancel} pendingLabel={busy ? text.cancelling : undefined}>
                {text.cancel}
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setWentBack(true);
                  setAsking(false);
                }}
              >
                {text.keep}
              </Button>
            </div>
          </>
        ) : (
          <button
            type="button"
            // biome-ignore lint/a11y/noAutofocus: quem voltou da pergunta continua de onde estava.
            autoFocus={wentBack}
            disabled={busy}
            onClick={() => setAsking(true)}
            className="min-h-11 cursor-pointer text-danger text-sm underline underline-offset-3"
          >
            {text.cancel}
          </button>
        ))}
    </div>
  );
}
