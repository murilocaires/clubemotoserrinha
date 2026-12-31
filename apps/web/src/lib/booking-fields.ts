import {
  addDays,
  calendarDateSchema,
  createBookingSchema,
  mobilePhoneSchema,
  periodErrors,
  type RentalPeriod,
} from "@clube/contracts";
import { bike } from "@/content/bike";
import type { FieldErrors } from "./booking-client";

export const FIELD_ORDER = ["startDate", "endDate", "name", "phone"] as const;
export type BookingField = (typeof FIELD_ORDER)[number];
/** O que está nos campos, do jeito que a pessoa digitou. */
export type BookingValues = Record<BookingField, string>;

const text = bike.fieldErrors;
const isDate = (value: string) => calendarDateSchema.safeParse(value).success;

/** Datas do endereço da página; o que não for data vira campo vazio. */
export function readPeriod(params: { get(name: string): string | null }): RentalPeriod {
  const read = (name: string) => {
    const value = params.get(name) ?? "";
    return isDate(value) ? value : "";
  };
  return { startDate: read("retirada"), endDate: read("devolucao") };
}

export function dateErrors({ startDate, endDate }: RentalPeriod, today: string): FieldErrors {
  const hasStart = isDate(startDate);
  const hasEnd = isDate(endDate);
  // Com uma só data, a outra entra como válida para a regra apontar apenas a que existe.
  const errors = hasStart
    ? periodErrors({ startDate, endDate: hasEnd ? endDate : addDays(startDate, 1) }, today)
    : null;
  return {
    ...errors,
    ...(!hasStart && { startDate: text.startDate }),
    ...(!hasEnd && { endDate: text.endDate }),
  };
}

function nameError(name: string): string | undefined {
  const issue = createBookingSchema.shape.name.safeParse(name).error?.issues[0];
  if (!issue) return undefined;
  if (issue.code === "too_small") return text.nameRequired;
  return issue.code === "too_big" ? text.nameTooLong : text.nameInvalid;
}

export function validateBooking(values: BookingValues, today: string): FieldErrors {
  const name = nameError(values.name);
  return {
    ...dateErrors(values, today),
    ...(name && { name }),
    ...(!mobilePhoneSchema.safeParse(values.phone).success && { phone: text.phone }),
  };
}
