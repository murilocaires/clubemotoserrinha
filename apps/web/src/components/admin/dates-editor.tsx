"use client";

import {
  type AdminBookingDetail,
  addDays,
  changeDatesSchema,
  countDays,
  dateChangeErrors,
  MAX_STAFF_DAYS,
  quoteRental,
} from "@clube/contracts";
import { type FormEvent, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { bike } from "@/content/bike";
import { panel } from "@/content/panel";
import { useFieldErrors } from "@/lib/form-fields";
import { useHydrated } from "@/lib/hydrated";
import { formatCents } from "@/lib/money";
import { changeDates } from "@/lib/panel-client";

const text = panel.dates;
type Props = { booking: AdminBookingDetail; today: string };

/** Prorrogar, encurtar ou mudar as datas, com o novo total antes de salvar (RP-30). */
export function DatesEditor({ booking, today }: Props) {
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [isOpen, setIsOpen] = useState(false);
  const [wentBack, setWentBack] = useState(false);
  const [period, setPeriod] = useState({ startDate: "", endDate: "" });
  const isActive = booking.status === "ACTIVE";

  function open() {
    setOutcome(null);
    setPeriod({ startDate: booking.startDate, endDate: booking.endDate });
    setIsOpen(true);
  }

  function close(focusButton: boolean) {
    setWentBack(focusButton);
    setIsOpen(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setOutcome(null);
    const data = parse(form, changeDatesSchema);
    if (!data) return;
    const found = dateChangeErrors(data, { ...booking, isActive }, today);
    if (found) return void show(form, found);
    const result = await save(() => changeDates(booking.id, data), text.saved, text.failed);
    if (result?.kind === "done") close(false);
    if (result?.kind === "refused" && show(form, result.fields)) setOutcome(null);
  }

  const days = changeDatesSchema.safeParse(period).success ? countDays(period) : 0;
  const quote = days > 0 && days <= MAX_STAFF_DAYS ? quoteRental(booking.rates, days) : null;
  const difference = quote ? quote.totalCents - booking.totalCents : 0;
  const amount = formatCents(Math.abs(difference));

  return (
    <div className="pt-2 pb-3">
      <OutcomeMessage outcome={outcome} takeFocus={!isOpen && !wentBack} />
      {isOpen ? (
        <form method="post" noValidate onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              name="startDate"
              type="date"
              label={text.start}
              value={period.startDate}
              onChange={(event) => setPeriod({ ...period, startDate: event.target.value })}
              readOnly={isActive}
              required
              error={errors.startDate}
            />
            <Field
              autoFocus
              name="endDate"
              type="date"
              label={text.end}
              value={period.endDate}
              onChange={(event) => setPeriod({ ...period, endDate: event.target.value })}
              min={isActive ? today : addDays(today, 1)}
              required
              error={errors.endDate}
            />
          </div>
          <div aria-live="polite" className="rounded-control bg-surface-soft p-4">
            {quote ? (
              <>
                <p className="font-semibold text-base tabular-nums">
                  {text.total(formatCents(quote.totalCents))}
                </p>
                <p className="mt-1">
                  {panel.booking.days(days)}: {bike.summary.composition(quote)}
                </p>
                <p className="mt-1 text-text-muted">
                  {text.current(formatCents(booking.totalCents))}
                  {" · "}
                  {difference === 0
                    ? text.same
                    : difference > 0
                      ? text.more(amount)
                      : text.less(amount)}
                </p>
              </>
            ) : (
              <p>{text.choose}</p>
            )}
            <p className="mt-1 text-text-muted text-xs">{text.help}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" pendingLabel={busy ? text.saving : undefined}>
              {text.save}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => close(true)}>
              {text.back}
            </Button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          // biome-ignore lint/a11y/noAutofocus: quem voltou continua de onde estava.
          autoFocus={wentBack}
          disabled={!hydrated || busy}
          onClick={open}
          className="min-h-11 cursor-pointer underline underline-offset-3"
        >
          {isActive ? text.extend : text.edit}
        </button>
      )}
    </div>
  );
}
