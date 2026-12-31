"use client";

import type { AdminBookingDetail, BookingAction, ChangeBooking } from "@clube/contracts";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { panel } from "@/content/panel";
import { changeBooking } from "@/lib/panel-client";
import { boxClass, PanelBox } from "./panel-box";

const text = panel.actions;
type SimpleAction = Exclude<BookingAction, "confirm">;
type Outcome = { tone: "success" | "danger"; message: string };

/** Só mostra o que a api diz que dá para fazer agora. */
export function BookingActions({ booking }: { booking: AdminBookingDetail }) {
  const router = useRouter();
  const [asking, setAsking] = useState<SimpleAction | null>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const status = useRef<HTMLDivElement>(null);
  const busy = sending || refreshing;

  async function send(change: ChangeBooking) {
    if (busy) return;
    setSending(true);
    setOutcome(null);
    const result = await changeBooking(booking.id, change);
    setSending(false);
    if (result.kind === "unauthenticated") return router.replace("/entrar");

    setAsking(null);
    setOutcome(
      result.kind === "done"
        ? { tone: "success", message: text.done[change.action] }
        : { tone: "danger", message: result.kind === "refused" ? result.message : text.failed },
    );
    // Os botões usados vão sumir; o foco vai para o aviso do que aconteceu.
    status.current?.focus();
    startRefresh(() => router.refresh());
  }

  const simple = booking.actions.filter((action) => action !== "confirm");
  const pendingLabel = busy ? text.pending : undefined;
  const isChange = booking.status === "CONFIRMED";
  const isWaiting = booking.status === "PENDING" || isChange;

  return (
    <PanelBox title={text.title}>
      <div className={`space-y-5 p-5 text-sm ${boxClass}`}>
        <div
          ref={status}
          tabIndex={-1}
          aria-live="polite"
          className="empty:hidden focus:outline-none"
        >
          {outcome && <Notice tone={outcome.tone} title={outcome.message} />}
        </div>

        {booking.actions.length === 0 && <p className="text-text-muted">{text.none}</p>}
        {simple.length > 0 && isWaiting && !booking.actions.includes("confirm") && (
          <p className="text-text-muted">{text.expired}</p>
        )}

        {asking ? (
          <div className="space-y-4">
            <p className="font-medium text-base">{text.questions[asking]}</p>
            <div className="flex flex-wrap gap-3">
              <Button
                autoFocus
                onClick={() => send({ action: asking })}
                pendingLabel={pendingLabel}
              >
                {text.names[asking]}
              </Button>
              <Button variant="secondary" onClick={() => setAsking(null)} disabled={busy}>
                {text.back}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {isChange && simple.includes("pickUp") && (
              <Button onClick={() => setAsking("pickUp")} disabled={busy}>
                {text.names.pickUp}
              </Button>
            )}
            {booking.actions.includes("confirm") && (
              <BikeChoice
                // Outra lista de motos ou outra situação: a escolha antiga não vale mais.
                key={`${booking.status}${booking.freeBikes.map(({ id }) => id).join()}`}
                bikes={booking.freeBikes}
                isChange={isChange}
                pendingLabel={pendingLabel}
                onChoose={(bikeId) => send({ action: "confirm", bikeId })}
              />
            )}
            <div className="flex flex-wrap gap-3 empty:hidden">
              {simple
                .filter((action) => action !== "pickUp")
                .map((action) => (
                  <Button
                    key={action}
                    variant={action === "return" ? "primary" : "secondary"}
                    onClick={() => setAsking(action)}
                    disabled={busy}
                  >
                    {text.names[action]}
                  </Button>
                ))}
            </div>
          </>
        )}
      </div>
    </PanelBox>
  );
}

type BikeChoiceProps = {
  bikes: AdminBookingDetail["freeBikes"];
  isChange: boolean;
  pendingLabel: string | undefined;
  onChoose: (bikeId: string) => void;
};

function BikeChoice({ bikes, isChange, pendingLabel, onChoose }: BikeChoiceProps) {
  const options = isChange ? bikes.filter(({ isCurrent }) => !isCurrent) : bikes;
  const [chosen, setChosen] = useState(options[0]?.id);

  if (!chosen) {
    if (isChange) return null;
    return (
      <Notice tone="warning" title={text.noFreeBike.title}>
        {text.noFreeBike.text}
      </Notice>
    );
  }

  const form = (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onChoose(chosen);
      }}
    >
      <fieldset>
        <legend className="font-medium text-base">{text.chooseBike}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map(({ id, plate }) => (
            <label
              key={id}
              className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-border-control px-4 font-medium has-checked:border-surface-strong has-checked:bg-action-soft"
            >
              <input
                type="radio"
                name="bikeId"
                value={id}
                checked={id === chosen}
                onChange={() => setChosen(id)}
                className="size-4 accent-surface-strong"
              />
              {plate}
            </label>
          ))}
        </div>
      </fieldset>
      <Button
        type="submit"
        variant={isChange ? "secondary" : "primary"}
        pendingLabel={pendingLabel}
      >
        {isChange ? text.changeBike : text.names.confirm}
      </Button>
    </form>
  );
  if (!isChange) return form;
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-3 font-medium">{text.changeBike}</summary>
      <div className="mt-2">{form}</div>
    </details>
  );
}
