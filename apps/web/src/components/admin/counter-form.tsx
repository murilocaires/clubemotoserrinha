"use client";

import {
  createCounterBookingSchema,
  type FreeBikes,
  quoteRental,
  type RentalPeriod,
} from "@clube/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { boxClass, PanelBox } from "@/components/common/panel-box";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PriceSummary } from "@/components/ui/price-summary";
import { bike } from "@/content/bike";
import { panel } from "@/content/panel";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { createIdempotencyKeys } from "@/lib/idempotency";
import { formatCents } from "@/lib/money";
import { createCounterBooking, createdBookingId } from "@/lib/panel-client";

const text = panel.counter;
const contactSchema = createCounterBookingSchema.pick({ name: true, phone: true });
type Props = { period: RentalPeriod; days: number; models: FreeBikes["models"] };

/** Moto, total e contato de quem está na loja (RP-31). */
export function CounterForm({ period, days, models }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [keys] = useState(() => createIdempotencyKeys());
  const [isDone, setIsDone] = useState(false);
  const [chosen, setChosen] = useState("");

  // A moto escolhida pode ter sido reservada enquanto isso: aí vale a primeira da lista.
  const options = models.flatMap((model) => model.bikes.map(({ id }) => ({ id, model })));
  const selected = options.find(({ id }) => id === chosen) ?? options[0];
  if (!selected) return null;
  const { id: bikeId, model } = selected;
  const quote = quoteRental(model.rates, days);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || isDone) return;
    const form = event.currentTarget;
    setOutcome(null);
    const contact = parse(form, contactSchema);
    if (!contact) return;
    const data = { bikeId, ...period, ...contact, expectedTotalCents: quote.totalCents };
    const idempotencyKey = keys.keyFor(data);
    const write = () => createCounterBooking({ idempotencyKey, ...data });
    const result = await save(write, text.saved, text.failed);
    const id = result?.kind === "done" ? createdBookingId(result.body) : undefined;
    if (id) {
      setIsDone(true);
      router.push(`/admin/pedidos/${id}`);
    }
    if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-7">
      <PanelBox title={text.bike}>
        <fieldset className={`divide-y divide-panel-border px-5 ${boxClass}`}>
          <legend className="sr-only">{text.bikeLegend}</legend>
          {models.map(({ id, name, rates, bikes }) => (
            <div key={id} className="py-4">
              <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span className="wrap-anywhere font-semibold">{name}</span>
                <span className="tabular-nums">
                  {formatCents(quoteRental(rates, days).totalCents)}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {bikes.map(({ id: option, plate }) => (
                  <label
                    key={option}
                    className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-border-control px-4 font-medium text-sm has-checked:border-surface-strong has-checked:bg-action-soft"
                  >
                    <input
                      type="radio"
                      name="bikeId"
                      value={option}
                      checked={option === bikeId}
                      onChange={() => setChosen(option)}
                      className="size-4 accent-surface-strong"
                    />
                    {plate}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      </PanelBox>
      <PanelBox title={text.customer}>
        <div className={`space-y-5 p-5 ${boxClass}`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              name="name"
              label={text.name}
              autoComplete="off"
              required
              disabled={!hydrated}
              error={errors.name}
            />
            <Field
              name="phone"
              type="tel"
              label={text.phone}
              help={text.phoneHelp}
              autoComplete="off"
              required
              disabled={!hydrated}
              error={errors.phone}
            />
          </div>
          <div aria-live="polite" className="border-panel-border border-t pt-5">
            <PriceSummary
              label={text.total(panel.booking.days(days))}
              total={formatCents(quote.totalCents)}
              detail={`${model.name}: ${bike.summary.composition(quote)}`}
            />
          </div>
          <OutcomeMessage outcome={outcome} />
          <Button
            type="submit"
            block
            disabled={!hydrated}
            pendingLabel={busy || isDone ? text.saving : undefined}
          >
            {text.save}
          </Button>
        </div>
      </PanelBox>
    </form>
  );
}
