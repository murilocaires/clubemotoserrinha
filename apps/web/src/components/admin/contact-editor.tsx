"use client";

import { type AdminBookingDetail, updateContactSchema } from "@clube/contracts";
import { type FormEvent, useState } from "react";
import { OutcomeMessage } from "@/components/common/outcome";
import { useSave } from "@/components/common/use-save";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { panel } from "@/content/panel";
import { useFieldErrors } from "@/lib/form-fields";
import { formatPhone } from "@/lib/format";
import { useHydrated } from "@/lib/hydrated";
import { eraseContact, updateContact } from "@/lib/panel-client";

const text = panel.contact;

/** Corrigir ou apagar o contato quando a pessoa pede (RP-28). */
export function ContactEditor({ booking }: { booking: AdminBookingDetail }) {
  const { id, customerName, customerPhone, canEraseContact } = booking;
  const hydrated = useHydrated();
  const { busy, outcome, setOutcome, save } = useSave();
  const { errors, show, parse } = useFieldErrors();
  const [open, setOpen] = useState<"edit" | "erase" | null>(null);
  /** O botão da pergunta fechada em "Voltar" recebe o foco de volta. */
  const [returnTo, setReturnTo] = useState<"edit" | "erase" | null>(null);

  function start(next: "edit" | "erase") {
    setOutcome(null);
    setOpen(next);
  }

  function close(focus: "edit" | "erase" | null) {
    setReturnTo(focus);
    setOpen(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setOutcome(null);
    const data = parse(form, updateContactSchema);
    if (!data) return;
    const result = await save(() => updateContact(id, data), text.saved, text.failed);
    if (result?.kind === "done") close(null);
    if (result?.kind === "refused") show(form, result.fields);
  }

  async function erase() {
    await save(() => eraseContact(id), text.erased, text.failed);
    close(null);
  }

  const back = (
    <Button variant="secondary" disabled={busy} onClick={() => close(open)}>
      {text.back}
    </Button>
  );
  const linkClass = "min-h-11 cursor-pointer underline underline-offset-3";
  const hasContact = customerName !== null || customerPhone !== null;

  return (
    <div className="mt-4">
      <OutcomeMessage
        outcome={outcome}
        takeFocus={!hasContact || (open === null && returnTo === null)}
      />
      {open === "edit" && hasContact && (
        <form method="post" noValidate onSubmit={submit} className="space-y-4">
          <Field
            autoFocus
            name="name"
            label={text.name}
            defaultValue={customerName ?? ""}
            autoComplete="off"
            required
            error={errors.name}
          />
          <Field
            name="phone"
            type="tel"
            label={text.phone}
            defaultValue={formatPhone(customerPhone ?? "")}
            autoComplete="off"
            required
            error={errors.phone}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" pendingLabel={busy ? text.saving : undefined}>
              {text.save}
            </Button>
            {back}
          </div>
        </form>
      )}
      {open === "erase" && (
        <div className="space-y-4">
          <p className="font-medium">{text.question}</p>
          {booking.otherBookings.length > 0 && <p>{text.others(booking.otherBookings.length)}</p>}
          <div className="flex flex-wrap gap-3">
            <Button autoFocus onClick={erase} pendingLabel={busy ? text.erasing : undefined}>
              {text.erase}
            </Button>
            {back}
          </div>
        </div>
      )}
      {open === null && hasContact && (
        <div className="flex flex-wrap gap-x-5">
          <button
            type="button"
            // biome-ignore lint/a11y/noAutofocus: quem voltou continua de onde estava.
            autoFocus={returnTo === "edit"}
            disabled={!hydrated || busy}
            onClick={() => start("edit")}
            className={linkClass}
          >
            {text.edit}
          </button>
          {canEraseContact && (
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: quem voltou continua de onde estava.
              autoFocus={returnTo === "erase"}
              disabled={!hydrated || busy}
              onClick={() => start("erase")}
              className={`text-danger ${linkClass}`}
            >
              {text.erase}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
