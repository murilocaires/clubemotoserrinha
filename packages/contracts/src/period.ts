import { z } from "zod";

/** Limites do pedido pelo site (RP-10). */
export const MAX_RENTAL_DAYS = 90;
export const MAX_ADVANCE_DAYS = 60;
/** Na loja a equipe combina direto com o cliente, então o limite é folgado (RP-30, RP-31). */
export const MAX_STAFF_DAYS = 365;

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

type PeriodErrors = Partial<Record<keyof RentalPeriod, string>>;
export const STAFF_LIMITS = { maxAdvance: MAX_STAFF_DAYS, maxDays: MAX_STAFF_DAYS };

/**
 * Regras do período que dependem de "hoje". Fica fora do schema porque a api precisa
 * reconhecer o reenvio de um pedido (CA-11) antes de aplicá-las.
 * Devolve `null` quando o período é aceito.
 */
export function periodErrors(
  { startDate, endDate }: RentalPeriod,
  today: string,
  { maxAdvance = MAX_ADVANCE_DAYS, maxDays = MAX_RENTAL_DAYS } = {},
): PeriodErrors | null {
  const errors: PeriodErrors = {};
  const lastStart = addDays(today, maxAdvance);
  if (startDate < today || startDate > lastStart) {
    errors.startDate = `Escolha a retirada entre ${formatCalendarDate(today)} e ${formatCalendarDate(lastStart)}.`;
  }
  const days = countDays({ startDate, endDate });
  if (days < 1) {
    errors.endDate = "A devolução precisa ser depois do dia da retirada.";
  } else if (days > maxDays) {
    errors.endDate = `O limite é de ${maxDays} dias: devolução até ${formatCalendarDate(addDays(startDate, maxDays))}.`;
  }
  return errors.startDate || errors.endDate ? errors : null;
}

/**
 * Regras de mudar as datas de um pedido (RP-30). A retirada que não mudou pode já ter passado;
 * com a moto na rua, só a devolução muda.
 */
export function dateChangeErrors(
  next: RentalPeriod,
  current: RentalPeriod & { isActive: boolean },
  today: string,
): PeriodErrors | null {
  const keepsStart = next.startDate === current.startDate;
  if (current.isActive && !keepsStart) {
    return { startDate: "A moto já saiu: só dá para mudar a devolução." };
  }
  if (keepsStart && next.endDate === current.endDate) {
    return { endDate: "Escolha uma data diferente da atual." };
  }
  const errors = periodErrors(next, keepsStart ? next.startDate : today, STAFF_LIMITS);
  if (errors) return errors;
  if (current.isActive ? next.endDate < today : next.endDate <= today) {
    return { endDate: "A devolução já passou. Escolha uma data mais à frente." };
  }
  return null;
}
