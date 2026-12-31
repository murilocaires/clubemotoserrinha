"use client";

import type { AdminBookingDetail, BookingAction, ChangeBooking } from "@clube/contracts";
import { useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { panel } from "@/content/panel";
import { changeBooking } from "@/lib/panel-client";

const text = panel.actions;
type SimpleAction = Exclude<BookingAction, "confirm" | "swap">;
const isSimple = (action: BookingAction): action is SimpleAction =>
  action !== "confirm" && action !== "swap";

/** Só mostra o que a api diz que dá para fazer agora. */
export function BookingActions({ booking }: { booking: AdminBookingDetail }) {
  const { busy, outcome, save } = useSave();
  const [asking, setAsking] = useState<SimpleAction | null>(null);
  /** Ação cuja pergunta foi fechada em "Voltar": o botão dela recebe o foco de volta. */
  const [returnTo, setReturnTo] = useState<SimpleAction | null>(null);
  const { actions } = booking;

  async function send(change: ChangeBooking) {
    const write = () => changeBooking(booking.id, change);
    const result = await save(write, text.done[change.action], text.failed);
    if (!result || result.kind === "unauthenticated") return;
    setReturnTo(null);
    setAsking(null);
  }

  const simple = actions.filter(isSimple);
  const simpleButtons = simple.map((action) => (
    <Button
      key={action}
      variant={action === "pickUp" || action === "return" ? "primary" : "secondary"}
      autoFocus={action === returnTo}
      onClick={() => setAsking(action)}
      disabled={busy}
    >
      {text.names[action]}
    </Button>
  ));
  const pendingLabel = busy ? text.pending : undefined;
  const choice = actions.find((action) => action === "confirm" || action === "swap");
  const isPast =
    (booking.status === "PENDING" || booking.status === "CONFIRMED") && choice === undefined;

  return (
    <PanelBox title={text.title}>
      <div className={`p-5 text-sm ${boxClass}`}>
        <OutcomeMessage outcome={outcome} takeFocus />
        <div className="space-y-5">
          {actions.length === 0 && <p className="text-text-muted">{text.none}</p>}
          {isPast && <p className="text-text-muted">{text.expired}</p>}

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
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    setReturnTo(asking);
                    setAsking(null);
                  }}
                >
                  {text.back}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {choice !== "confirm" && <div className="flex flex-wrap gap-3">{simpleButtons}</div>}
              {choice && (
                <BikeChoice
                  // Outra situação ou outra moto: a escolha antiga não vale mais.
                  key={`${booking.status}${booking.plate}${booking.freeBikes.length}`}
                  bikes={booking.freeBikes}
                  isSwap={choice === "swap"}
                  pendingLabel={pendingLabel}
                  onChoose={(bikeId) => send({ action: choice, bikeId })}
                />
              )}
              {choice === "confirm" && simpleButtons}
            </>
          )}
        </div>
      </div>
    </PanelBox>
  );
}

type BikeChoiceProps = {
  bikes: AdminBookingDetail["freeBikes"];
  isSwap: boolean;
  pendingLabel: string | undefined;
  onChoose: (bikeId: string) => void;
};

function BikeChoice({ bikes, isSwap, pendingLabel, onChoose }: BikeChoiceProps) {
  const options = isSwap ? bikes.filter(({ isCurrent }) => !isCurrent) : bikes;
  const [chosen, setChosen] = useState(options[0]?.id);

  if (!chosen) {
    if (isSwap) return null;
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
      <Button type="submit" variant={isSwap ? "secondary" : "primary"} pendingLabel={pendingLabel}>
        {isSwap ? text.names.swap : text.names.confirm}
      </Button>
    </form>
  );
  if (!isSwap) return form;
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-3 font-medium">{text.names.swap}</summary>
      <div className="mt-2">{form}</div>
    </details>
  );
}
