import {
  addDays,
  type BookingReceipt,
  countDays,
  createBookingSchema,
  formatCalendarDate,
  MAX_ADVANCE_DAYS,
  MAX_RENTAL_DAYS,
  quoteRental,
  type RentalPeriod,
} from "@clube/contracts";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { account } from "@/content/account";
import { bike } from "@/content/bike";
import {
  type AvailabilityResult,
  checkAvailability,
  type FieldErrors,
  type SubmitResult,
  submitBooking,
} from "@/lib/booking-client";
import {
  type BookingField,
  type BookingValues,
  FIELD_ORDER,
  validateBooking,
} from "@/lib/booking-fields";
import { useHydrated } from "@/lib/hydrated";
import { createIdempotencyKeys } from "@/lib/idempotency";
import { formatCents } from "@/lib/money";
import { BookingSummary, type SummaryState } from "./booking-summary";
import { useRates } from "./rates";

type Submission =
  | { kind: "idle" | "sending" }
  | { kind: "priceChanged"; oldTotalCents: number }
  | Extract<SubmitResult, { kind: "failed" | "rejected" | "rateLimited" }>;

/** Resultado ligado às datas consultadas: com outras datas na tela, ele deixa de valer. */
type Check = { query: string; result: AvailabilityResult; onSubmit: boolean };

type BookingFormProps = {
  slug: string;
  /** Calculado no servidor: o relógio do celular pode errar. */
  today: string;
  initialPeriod: RentalPeriod;
  focusStart: boolean;
  /** De quem entrou na conta. */
  contact: { name: string; phone: string };
  onConfirmed: (receipt: BookingReceipt, phone: string, idempotencyKey: string) => void;
};

const isDateField = (field: BookingField) => field === "startDate" || field === "endDate";

export function BookingForm(props: BookingFormProps) {
  const { slug, today, initialPeriod, focusStart, contact, onConfirmed } = props;
  const [rates, setRates] = useRates();
  const [values, setValues] = useState<BookingValues>({ ...initialPeriod, ...contact });
  const [revealed, setRevealed] = useState<Partial<Record<BookingField, boolean>>>({
    startDate: initialPeriod.startDate !== "",
    endDate: initialPeriod.endDate !== "",
  });
  const [apiErrors, setApiErrors] = useState<FieldErrors>({});
  const [check, setCheck] = useState<Check | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [submission, setSubmission] = useState<Submission>({ kind: "idle" });
  const [idempotencyKeys] = useState(() => createIdempotencyKeys());
  const hydrated = useHydrated();
  const inputs = useRef<Partial<Record<BookingField, HTMLInputElement | null>>>({});
  const summary = useRef<HTMLDivElement>(null);

  const { startDate, endDate } = values;
  const errors: FieldErrors = { ...apiErrors, ...validateBooking(values, today) };
  const hasPeriod = !errors.startDate && !errors.endDate;
  const quote = hasPeriod ? quoteRental(rates, countDays({ startDate, endDate })) : null;
  const query = `${startDate}/${endDate}/${attempt}`;
  const currentCheck = check?.query === query ? check : null;
  const sending = submission.kind === "sending";

  useEffect(() => {
    if (focusStart) inputs.current.startDate?.focus();
  }, [focusStart]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (hasPeriod) {
      url.searchParams.set("retirada", startDate);
      url.searchParams.set("devolucao", endDate);
    } else {
      url.searchParams.delete("retirada");
      url.searchParams.delete("devolucao");
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [hasPeriod, startDate, endDate]);

  useEffect(() => {
    if (!hasPeriod) return;
    const controller = new AbortController();
    checkAvailability(slug, { startDate, endDate }, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setCheck({ query, result, onSubmit: false });
      if (result.kind === "invalid") showApiErrors(result.fields);
    });
    return () => controller.abort();
  }, [slug, startDate, endDate, hasPeriod, query]);

  function showApiErrors(fields: FieldErrors) {
    setApiErrors(fields);
    // Só o que a api apontou: a consulta de datas não deve acusar nome e telefone ainda vazios.
    const pointed = FIELD_ORDER.filter((field) => fields[field]).map((field) => [field, true]);
    setRevealed((current) => ({ ...current, ...Object.fromEntries(pointed) }));
  }

  function change(field: BookingField, value: string) {
    // O iPhone abre o calendário mesmo com o campo em `readOnly`.
    if (sending) return;
    setValues((current) => ({ ...current, [field]: value }));
    setApiErrors(({ [field]: _, ...others }) =>
      isDateField(field) ? { ...others, startDate: undefined, endDate: undefined } : others,
    );
    // O calendário do celular não tira o foco do campo. Ano começando em zero é digitação no meio.
    if (isDateField(field) && value && !value.startsWith("0")) reveal(field);
    setSubmission((current) =>
      current.kind === "priceChanged" && !isDateField(field) ? current : { kind: "idle" },
    );
  }

  function reveal(field: BookingField) {
    setRevealed((current) => ({ ...current, [field]: true }));
  }

  function focusFirst(invalid: FieldErrors) {
    const first = FIELD_ORDER.find((field) => invalid[field]);
    if (first) inputs.current[first]?.focus();
  }

  function retryCheck() {
    setAttempt((current) => current + 1);
    // O botão tocado some da tela; o foco fica na região que vai mudar.
    summary.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    if (Object.values(errors).some(Boolean)) {
      setRevealed({ startDate: true, endDate: true, name: true, phone: true });
      focusFirst(errors);
      return;
    }
    if (!quote || currentCheck?.result.kind !== "available") return;

    const booking = createBookingSchema.omit({ idempotencyKey: true }).parse({
      bikeModelSlug: slug,
      startDate,
      endDate,
      name: values.name,
      phone: values.phone,
      expectedTotalCents: quote.totalCents,
    });
    const idempotencyKey = idempotencyKeys.keyFor(booking);
    if (event.nativeEvent instanceof SubmitEvent) event.nativeEvent.submitter?.focus();
    setSubmission({ kind: "sending" });
    const result = await submitBooking({ ...booking, idempotencyKey });

    switch (result.kind) {
      case "confirmed":
        onConfirmed(result.receipt, values.phone, idempotencyKey);
        return;
      case "invalid":
        setSubmission({ kind: "idle" });
        showApiErrors(result.fields);
        focusFirst(result.fields);
        return;
      case "unavailable":
        setSubmission({ kind: "idle" });
        setCheck({ query, result, onSubmit: true });
        summary.current?.focus();
        return;
      case "priceChanged":
        setRates(result.rates);
        setSubmission({ kind: "priceChanged", oldTotalCents: quote.totalCents });
        return;
      case "rejected":
        idempotencyKeys.discard();
        setSubmission(result);
        return;
      default:
        setSubmission(result);
    }
  }

  function summaryState(): SummaryState {
    if (!quote) return { kind: "noDates" };
    if (!currentCheck) return { kind: "checking", quote };
    const { result, onSubmit } = currentCheck;
    if (result.kind === "available") return { kind: "available", quote };
    if (result.kind === "unavailable") return { kind: "unavailable", onSubmit };
    return { kind: "failed" };
  }

  const fieldProps = (field: BookingField) => ({
    ref: (input: HTMLInputElement | null) => {
      inputs.current[field] = input;
    },
    name: field,
    value: values[field],
    error: revealed[field] ? errors[field] : undefined,
    // O que fosse digitado antes da hidratação se perderia.
    disabled: !hydrated,
    readOnly: sending,
    required: true,
    onChange: (event: { target: HTMLInputElement }) => change(field, event.target.value),
    onBlur: () => values[field] && reveal(field),
  });

  const lastStart = addDays(today, MAX_ADVANCE_DAYS);
  const validStart = errors.startDate ? null : startDate;
  const newTotal = quote ? formatCents(quote.totalCents) : "";

  return (
    <form
      // Com o botão travado até a hidratação, impede que nome e WhatsApp caiam na URL.
      method="post"
      noValidate
      onSubmit={submit}
      className="mt-5 space-y-6"
    >
      <div className="space-y-4">
        <Field
          {...fieldProps("startDate")}
          type="date"
          label={bike.dates.start}
          help={bike.dates.startHelp(formatCalendarDate(lastStart))}
          min={today}
          max={lastStart}
        />
        <Field
          {...fieldProps("endDate")}
          type="date"
          label={bike.dates.end}
          help={bike.dates.endHelp(MAX_RENTAL_DAYS)}
          min={addDays(validStart ?? today, 1)}
          max={addDays(validStart ?? lastStart, MAX_RENTAL_DAYS)}
        />
      </div>

      <BookingSummary ref={summary} state={summaryState()} onRetry={retryCheck} />

      <section aria-labelledby="contact-title" className="space-y-4">
        <h2 id="contact-title" className="font-bold text-xl">
          {bike.contact.title}
        </h2>
        <Field
          {...fieldProps("name")}
          label={bike.contact.name}
          autoComplete="name"
          autoCapitalize="words"
        />
        <Field
          {...fieldProps("phone")}
          type="tel"
          label={bike.contact.phone}
          help={bike.contact.phoneHelp}
          autoComplete="tel"
        />

        {submission.kind === "failed" && (
          <Notice role="alert" tone="danger" title={bike.submitError.title}>
            {bike.submitError.message}
          </Notice>
        )}
        {submission.kind === "rejected" && (
          <Notice role="alert" tone="danger" title={bike.rejected.title}>
            {bike.rejected.message}
          </Notice>
        )}
        {submission.kind === "rateLimited" && (
          <Notice role="alert" tone="warning" title={bike.rateLimited.title}>
            {submission.message}
          </Notice>
        )}
        {submission.kind === "priceChanged" && (
          <Notice role="alert" tone="warning" title={bike.priceChanged.title}>
            {bike.priceChanged.message(formatCents(submission.oldTotalCents), newTotal)}
          </Notice>
        )}

        <p className="text-text-muted text-xs leading-relaxed">
          {bike.privacy}{" "}
          <Link href="/privacidade" target="_blank" className="underline underline-offset-3">
            {account.register.privacyLink}
          </Link>
        </p>
        <Button
          type="submit"
          // Sem isto o campo perde o foco no toque, o erro dele aparece e empurra o botão para longe.
          onMouseDown={(event) => event.preventDefault()}
          block
          disabled={!hydrated || (hasPeriod && currentCheck?.result.kind !== "available")}
          pendingLabel={sending ? bike.submit.pending : undefined}
        >
          {submission.kind === "priceChanged"
            ? bike.priceChanged.accept(newTotal)
            : submission.kind === "failed"
              ? bike.submit.retry
              : bike.submit.action}
        </Button>
        <p className="text-center text-text-muted text-xs">{bike.submit.note}</p>
      </section>
    </form>
  );
}
