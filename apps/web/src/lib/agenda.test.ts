import type { AgendaBooking } from "@clube/contracts";
import { expect, test } from "vitest";
import { type AgendaCell, agendaCells, agendaDays, waitingForLate } from "./agenda";

const days = agendaDays("2027-03-10", 7);
const today = "2027-03-12";
const booking = (startDate: string, endDate: string, isLate = false): AgendaBooking => ({
  id: startDate,
  code: "ABCD2345",
  status: isLate ? "ACTIVE" : "CONFIRMED",
  customerName: "Ana",
  startDate,
  endDate,
  isLate,
});
/** "." livre, "x" manutenção e o tamanho de cada reserva. */
const draw = (cells: AgendaCell[]) =>
  cells.map((cell) => (cell.kind === "booking" ? cell.days : cell.kind === "free" ? "." : "x"));
const row = (bookings: AgendaBooking[], status: "AVAILABLE" | "MAINTENANCE" = "AVAILABLE") =>
  draw(agendaCells({ status, bookings }, days, today));

test.each([
  ["sem reserva, tudo livre", [], [".", ".", ".", ".", ".", ".", "."]],
  [
    "o dia da devolução fica livre",
    [booking("2027-03-11", "2027-03-13")],
    [".", 2, ".", ".", ".", "."],
  ],
  [
    "corta o que passa das pontas",
    [booking("2027-03-01", "2027-03-12"), booking("2027-03-15", "2027-04-01")],
    [2, ".", ".", ".", 2],
  ],
  [
    "uma sai no dia em que a outra volta",
    [booking("2027-03-10", "2027-03-12"), booking("2027-03-12", "2027-03-17")],
    [2, 5],
  ],
  [
    "a atrasada ocupa até hoje",
    [booking("2027-03-01", "2027-03-05", true)],
    [3, ".", ".", ".", "."],
  ],
  [
    "a atrasada vem antes da reserva que devia começar hoje",
    [booking("2027-03-01", "2027-03-11", true), booking("2027-03-12", "2027-03-15")],
    [3, 2, ".", "."],
  ],
  [
    "a atrasada cobre até hoje a reserva que já passou",
    [booking("2027-03-01", "2027-03-05", true), booking("2027-03-10", "2027-03-11")],
    [3, ".", ".", ".", "."],
  ],
])("%s", (_, bookings, expected) => {
  expect(row(bookings)).toEqual(expected);
});

test("avisa quais reservas esperam a moto atrasada", () => {
  const late = booking("2027-03-01", "2027-03-05", true);
  const now = booking("2027-03-12", "2027-03-15");
  const future = booking("2027-03-20", "2027-03-22");
  expect(waitingForLate({ bookings: [late, now, future] }, today)).toEqual([now]);
  expect(waitingForLate({ bookings: [now, future] }, today)).toEqual([]);
});

test("em manutenção, só os dias sem reserva aparecem parados", () => {
  expect(row([booking("2027-03-10", "2027-03-15")], "MAINTENANCE")).toEqual([5, "x", "x"]);
});
