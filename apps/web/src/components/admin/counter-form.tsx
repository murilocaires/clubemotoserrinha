"use client";

import {
  type CreateCounterBooking,
  countDays,
  createCounterBookingSchema,
  type FreeBikes,
  formatCalendarDate,
  quoteRental,
  type RentalPeriod,
} from "@clube/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { boxClass, Empty, PanelBox } from "@/components/common/panel-box";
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
/** `null` enquanto não há datas válidas. */
type Props = { period: RentalPeriod; models: FreeBikes["models"] | null };

/** Moto, total e contato de quem está na loja (RP-31). */
export function CounterForm({ period, models }: Props) {
  const router = useRouter();
  const errorId = useId();
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [keys] = useState(() => createIdempotencyKeys());
  const [contact, setContact] = useState({ name: "", phone: "" });
  /** Envio sem resposta: pode ter sido gravado, então só dá para repetir exatamente o mesmo. */
  const [unconfirmed, setUnconfirmed] = useState<CreateCounterBooking | null>(null);
  const [sentPlate, setSentPlate] = useState("");
  /** Datas em tela no último envio: com outras, o aviso dele não vale mais. */
  const [sentPeriod, setSentPeriod] = useState("");
  /** Ao confirmar, o botão tocado some: o aviso recebe o foco. */
  const [wasRetry, setWasRetry] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [chosen, setChosen] = useState("");
  const [bikeMissing, setBikeMissing] = useState(false);

  // Sem moto marcada de início: a placa errada passaria despercebida. A escolhida pode ter sido
  // reservada enquanto isso; aí a pessoa escolhe de novo.
  const periodKey = `${period.startDate}${period.endDate}`;
  const currentOutcome = sentPeriod === periodKey ? outcome : null;
  const days = models ? countDays(period) : 0;
  const model = models?.find(({ bikes }) => bikes.some(({ id }) => id === chosen));
  const quote = model && quoteRental(model.rates, days);
  const bikeId = model && chosen;
  const plate = model?.bikes.find(({ id }) => id === chosen)?.plate;

  async function send(data: CreateCounterBooking) {
    setSentPeriod(periodKey);
    setWasRetry(unconfirmed !== null);
    const write = () => createCounterBooking(data);
    // Recarregar tiraria da lista a moto que talvez já seja desta locação.
    const result = await save(write, text.saved, text.failed, { refreshOnFailure: false });
    if (!result) return null;
    setUnconfirmed(result.kind === "failed" ? data : null);
    const id = result.kind === "done" ? createdBookingId(result.body) : undefined;
    if (id) {
      setIsDone(true);
      router.push(`/admin/pedidos/${id}`);
    }
    return result;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || isDone) return;
    const form = event.currentTarget;
    setOutcome(null);
    setBikeMissing(!quote);
    if (!quote || !bikeId) return form.querySelector<HTMLInputElement>("[name=bikeId]")?.focus();
    const parsed = parse(form, contactSchema);
    if (!parsed) return;
    const data = { bikeId, ...period, ...parsed, expectedTotalCents: quote.totalCents };
    setSentPlate(plate ?? "");
    const result = await send({ idempotencyKey: keys.keyFor(data), ...data });
    if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
  }

  if (unconfirmed) {
    return (
      <PanelBox title={text.unconfirmed}>
        <div className={`p-5 text-sm ${boxClass}`}>
          <OutcomeMessage outcome={outcome} takeFocus />
          <p className="wrap-anywhere mb-5">
            {unconfirmed.name}, {sentPlate}, {formatCalendarDate(unconfirmed.startDate)} a{" "}
            {formatCalendarDate(unconfirmed.endDate)}, {formatCents(unconfirmed.expectedTotalCents)}
          </p>
          <Button onClick={() => send(unconfirmed)} pendingLabel={busy ? text.saving : undefined}>
            {text.retry}
          </Button>
        </div>
      </PanelBox>
    );
  }
  if (!models) return <p className="text-sm text-text-muted">{text.noDates}</p>;
  if (models.length === 0 && !isDone) {
    return (
      <div>
        <OutcomeMessage outcome={currentOutcome} takeFocus={wasRetry} />
        <Empty {...text.empty} />
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-7">
      <PanelBox title={text.bike}>
        <fieldset
          aria-describedby={bikeMissing ? errorId : undefined}
          className={`divide-y divide-panel-border px-5 ${boxClass}`}
        >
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
                      onChange={() => {
                        setChosen(option);
                        setBikeMissing(false);
                      }}
                      className="size-4 accent-surface-strong"
                    />
                    {plate}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
        {bikeMissing && (
          <p id={errorId} role="alert" className="mt-2 font-medium text-danger text-sm">
            {text.bikeMissing}
          </p>
        )}
      </PanelBox>
      <PanelBox title={text.customer}>
        <div className={`space-y-5 p-5 ${boxClass}`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              name="name"
              label={text.name}
              value={contact.name}
              onChange={(event) => setContact({ ...contact, name: event.target.value })}
              autoComplete="off"
              required
              disabled={!hydrated}
              error={errors.name}
            />
            <Field
              name="phone"
              type="tel"
              label={text.phone}
              value={contact.phone}
              onChange={(event) => setContact({ ...contact, phone: event.target.value })}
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
              total={quote && formatCents(quote.totalCents)}
              detail={
                quote ? `${model.name}: ${bike.summary.composition(quote)}` : text.bikeMissing
              }
            />
          </div>
          <OutcomeMessage outcome={currentOutcome} takeFocus={wasRetry} />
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
