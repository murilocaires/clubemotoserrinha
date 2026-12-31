"use client";

import { type AdminBike, type BikeStatus, bikeStatusSchema, plateSchema } from "@clube/contracts";
import { Trash2 } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { addBike, deleteBike, setBikeStatus, type WriteResult } from "@/lib/panel-client";

const text = panel.model;

export function BikesEditor({ modelId, bikes }: { modelId: string; bikes: AdminBike[] }) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const [error, setError] = useState<string>();
  /** O botão tocado na linha some ao terminar, então o aviso recebe o foco. */
  const [fromRow, setFromRow] = useState(false);
  const plate = useRef<HTMLInputElement>(null);

  function showError(message: string) {
    setError(message);
    plate.current?.focus();
  }

  async function change(write: () => Promise<WriteResult>, message: string) {
    setFromRow(true);
    await save(write, message);
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFromRow(false);
    setOutcome(null);
    setError(undefined);
    const form = event.currentTarget;
    const parsed = plateSchema.safeParse(new FormData(form).get("plate"));
    if (!parsed.success) return showError(parsed.error.issues[0]?.message ?? "");
    const result = await save(() => addBike(modelId, parsed.data), text.bikeAdded);
    if (result?.kind === "done") form.reset();
    if (result?.kind === "refused" && result.fields.plate) {
      setOutcome(null);
      showError(result.fields.plate);
    }
  }

  return (
    <div className="space-y-4">
      {bikes.length === 0 ? (
        <p className="text-text-muted">{text.bikesHelp}</p>
      ) : (
        <ul className="divide-y divide-panel-border">
          {bikes.map((bike) => (
            <BikeRow
              key={bike.id}
              bike={bike}
              locked={!hydrated || busy}
              pendingLabel={busy ? text.saving : undefined}
              onStatus={(status) => change(() => setBikeStatus(bike.id, status), text.bikeSaved)}
              onRemove={() => change(() => deleteBike(bike.id), text.bikeRemoved)}
            />
          ))}
        </ul>
      )}
      <OutcomeMessage outcome={outcome} takeFocus={fromRow} />
      <form method="post" noValidate onSubmit={add} className="space-y-3">
        <Field
          ref={plate}
          name="plate"
          label={text.plate}
          placeholder={text.platePlaceholder}
          autoComplete="off"
          autoCapitalize="characters"
          disabled={!hydrated}
          error={error}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={!hydrated}
          pendingLabel={busy ? text.saving : undefined}
        >
          {text.addBike}
        </Button>
      </form>
    </div>
  );
}

type BikeRowProps = {
  bike: AdminBike;
  locked: boolean;
  pendingLabel: string | undefined;
  onStatus: (status: BikeStatus) => Promise<void>;
  onRemove: () => Promise<void>;
};

/** Escolher não grava: no teclado, a seta passa por opções que a pessoa não quer. */
function BikeRow({ bike, locked, pendingLabel, onStatus, onRemove }: BikeRowProps) {
  const [chosen, setChosen] = useState<BikeStatus | null>(null);
  const [asking, setAsking] = useState(false);
  const [wentBack, setWentBack] = useState(false);
  const status = chosen ?? bike.status;

  if (asking) {
    return (
      <li className="space-y-3 py-3 first:pt-0">
        <p className="font-medium">{text.removeBikeQuestion(bike.plate)}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            autoFocus
            pendingLabel={pendingLabel}
            onClick={async () => {
              await onRemove();
              setAsking(false);
            }}
          >
            {text.removeBike}
          </Button>
          <Button
            variant="secondary"
            disabled={locked}
            onClick={() => {
              setWentBack(true);
              setAsking(false);
            }}
          >
            {panel.actions.back}
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="py-3 first:pt-0">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold tabular-nums">{bike.plate}</p>
          {bike.openBookings > 0 && (
            <p className="mt-0.5 text-text-muted text-xs">{text.openBookings(bike.openBookings)}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {bike.canDelete && (
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: quem voltou da pergunta continua de onde estava.
              autoFocus={wentBack}
              aria-label={`${text.removeBike} ${bike.plate}`}
              title={text.removeBike}
              disabled={locked}
              onClick={() => setAsking(true)}
              className="grid size-11 cursor-pointer place-items-center rounded-control text-danger hover:bg-danger-soft disabled:opacity-60"
            >
              <Trash2 aria-hidden="true" className="size-4.5" />
            </button>
          )}
          <select
            aria-label={text.statusOf(bike.plate)}
            value={status}
            disabled={locked}
            onChange={(event) => setChosen(bikeStatusSchema.parse(event.target.value))}
            className="min-h-11 rounded-control border border-border-control bg-surface px-3 text-sm disabled:opacity-60"
          >
            {bikeStatusSchema.options.map((option) => (
              <option key={option} value={option}>
                {panel.fleet.status[option]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {status !== bike.status && (
        <div className="mt-3 flex justify-end">
          <Button
            variant="secondary"
            pendingLabel={pendingLabel}
            onClick={async () => {
              await onStatus(status);
              setChosen(null);
            }}
          >
            {text.saveStatus}
          </Button>
        </div>
      )}
    </li>
  );
}
