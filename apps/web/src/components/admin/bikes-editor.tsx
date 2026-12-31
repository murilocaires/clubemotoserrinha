"use client";

import { type AdminBike, bikeStatusSchema, plateSchema } from "@clube/contracts";
import { Trash2 } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useHydrated } from "@/lib/hydrated";
import { addBike, deleteBike, setBikeStatus } from "@/lib/panel-client";
import { OutcomeMessage } from "./outcome";
import { useSave } from "./use-save";

const text = panel.model;

export function BikesEditor({ modelId, bikes }: { modelId: string; bikes: AdminBike[] }) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const [error, setError] = useState<string>();
  const plate = useRef<HTMLInputElement>(null);

  function showError(message: string) {
    setError(message);
    plate.current?.focus();
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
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
            <li key={bike.id} className="flex items-center justify-between gap-4 py-3 first:pt-0">
              <div>
                <p className="font-semibold tabular-nums">{bike.plate}</p>
                {bike.openBookings > 0 && (
                  <p className="mt-0.5 text-text-muted text-xs">
                    {text.openBookings(bike.openBookings)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                {bike.canDelete && (
                  <button
                    type="button"
                    aria-label={`${text.removeBike} ${bike.plate}`}
                    title={text.removeBike}
                    disabled={!hydrated || busy}
                    onClick={() => save(() => deleteBike(bike.id), text.bikeRemoved)}
                    className="grid size-11 cursor-pointer place-items-center rounded-control text-danger hover:bg-danger-soft disabled:opacity-60"
                  >
                    <Trash2 aria-hidden="true" className="size-4.5" />
                  </button>
                )}
                <select
                  aria-label={text.statusOf(bike.plate)}
                  value={bike.status}
                  disabled={!hydrated || busy}
                  onChange={(event) => {
                    const status = bikeStatusSchema.parse(event.target.value);
                    save(() => setBikeStatus(bike.id, status), text.bikeSaved);
                  }}
                  className="min-h-11 rounded-control border border-border-control bg-surface px-3 text-sm disabled:opacity-60"
                >
                  {bikeStatusSchema.options.map((status) => (
                    <option key={status} value={status}>
                      {panel.fleet.status[status]}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
      <OutcomeMessage outcome={outcome} takeFocus={outcome?.message === text.bikeRemoved} />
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
