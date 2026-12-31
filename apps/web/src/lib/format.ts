/** +5575900000000 vira (75) 90000-0000. */
export const formatPhone = (phone: string): string =>
  phone.replace(/^\+55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");

const moment = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Bahia",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Instante em hora de Serrinha: "10/03/2027, 22:30". */
export const formatMoment = (instant: string): string => moment.format(new Date(instant));

const longDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "quarta-feira, 10 de março" */
export const formatLongDate = (date: string): string => longDate.format(new Date(`${date}T00:00Z`));

const weekday = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });

/** "qua" */
export const formatWeekday = (date: string): string =>
  weekday.format(new Date(`${date}T00:00Z`)).replace(".", "");
