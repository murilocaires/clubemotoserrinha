import { z } from "zod";

/** Limites do pedido pelo site (RP-10). */
export const MAX_RENTAL_DAYS = 90;
export const MAX_ADVANCE_DAYS = 60;

/** Data de calendário AAAA-MM-DD, sem hora. Recusa data que não existe, como 30/02. */
export const calendarDateSchema = z.iso.date("Escolha uma data válida.");

/** Intervalo `[startDate, endDate)`: o dia da devolução fica livre para outra retirada (RP-01). */
export const rentalPeriodSchema = z.object({
  startDate: calendarDateSchema,
  endDate: calendarDateSchema,
});
export type RentalPeriod = z.infer<typeof rentalPeriodSchema>;

const DAY_MS = 86_400_000;
/** Conta sempre à meia-noite UTC, para o fuso da máquina nunca mover o dia. */
const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number): string =>
  new Date(toMs(date) + days * DAY_MS).toISOString().slice(0, 10);

export const countDays = ({ startDate, endDate }: RentalPeriod): number =>
  Math.round((toMs(endDate) - toMs(startDate)) / DAY_MS);

const bahiaDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Bahia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "Hoje" da locadora. Na web, use o valor calculado no servidor: o relógio do celular pode errar. */
export function todayInBahia(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    bahiaDate.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** 2027-03-10 vira 10/03/2027. */
export const formatCalendarDate = (date: string): string => date.split("-").reverse().join("/");

/**
 * Regras do período que dependem de "hoje". Fica fora do schema porque a api precisa
 * reconhecer o reenvio de um pedido (CA-11) antes de aplicá-las.
 * Devolve `null` quando o período é aceito.
 */
export function periodErrors(
  { startDate, endDate }: RentalPeriod,
  today: string,
): Partial<Record<keyof RentalPeriod, string>> | null {
  const errors: Partial<Record<keyof RentalPeriod, string>> = {};
  const lastStart = addDays(today, MAX_ADVANCE_DAYS);
  if (startDate < today || startDate > lastStart) {
    errors.startDate = `Escolha a retirada entre ${formatCalendarDate(today)} e ${formatCalendarDate(lastStart)}.`;
  }
  const days = countDays({ startDate, endDate });
  if (days < 1) {
    errors.endDate = "A devolução precisa ser depois do dia da retirada.";
  } else if (days > MAX_RENTAL_DAYS) {
    errors.endDate = `O limite é de ${MAX_RENTAL_DAYS} dias: devolução até ${formatCalendarDate(addDays(startDate, MAX_RENTAL_DAYS))}.`;
  }
  return errors.startDate || errors.endDate ? errors : null;
}
