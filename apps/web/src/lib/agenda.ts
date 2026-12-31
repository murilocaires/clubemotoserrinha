import { type AgendaBike, type AgendaBooking, addDays, countDays } from "@clube/contracts";

export type AgendaCell =
  | { kind: "free" | "maintenance"; day: string }
  | { kind: "booking"; day: string; days: number; booking: AgendaBooking };

/** Dias da agenda, a partir do primeiro. */
export const agendaDays = (startDate: string, total: number): string[] =>
  Array.from({ length: total }, (_, index) => addDays(startDate, index));

type Bookings = Pick<AgendaBike, "bookings">;

/** Reservas que já deviam ter começado, mas a moto ainda está com quem atrasou. */
export function waitingForLate({ bookings }: Bookings, today: string): AgendaBooking[] {
  if (!bookings.some(({ isLate }) => isLate)) return [];
  return bookings.filter(({ isLate, startDate }) => !isLate && startDate <= today);
}

/**
 * Linha de uma moto: cada reserva ocupa de uma vez os dias que tem na tela.
 * O dia da devolução fica livre (RP-01). A atrasada ocupa até hoje e vem antes das outras (RP-19).
 */
export function agendaCells(
  { status, bookings }: Bookings & Pick<AgendaBike, "status">,
  days: string[],
  today: string,
): AgendaCell[] {
  const afterToday = addDays(today, 1);
  const late = bookings.find(({ isLate }) => isLate);
  const periods = bookings.map((booking) => {
    const { startDate, endDate } = booking;
    if (booking === late) return { booking, start: startDate, end: afterToday };
    const covered = late && startDate < afterToday;
    return { booking, start: covered ? afterToday : startDate, end: endDate };
  });

  const cells: AgendaCell[] = [];
  for (let index = 0; index < days.length; ) {
    const day = days[index];
    if (!day) break;
    const period = periods.find(({ start, end }) => start <= day && day < end);
    if (!period) {
      cells.push({ kind: status === "MAINTENANCE" ? "maintenance" : "free", day });
      index += 1;
      continue;
    }
    const remaining = countDays({ startDate: day, endDate: period.end });
    const span = Math.min(remaining, days.length - index);
    cells.push({ kind: "booking", day, days: span, booking: period.booking });
    index += span;
  }
  return cells;
}
