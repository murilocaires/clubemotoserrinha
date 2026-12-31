import { expect, test } from "vitest";
import {
  addDays,
  calendarDateSchema,
  countDays,
  formatCalendarDate,
  periodErrors,
  todayInBahia,
} from "./index.ts";

const today = "2027-03-10";

test("hoje segue o relógio de Serrinha, não o UTC", () => {
  expect(todayInBahia(new Date("2027-03-11T01:30:00Z"))).toBe("2027-03-10");
  expect(todayInBahia(new Date("2027-03-11T02:59:59Z"))).toBe("2027-03-10");
  expect(todayInBahia(new Date("2027-03-11T03:00:00Z"))).toBe("2027-03-11");
});

test("conta dias de calendário através de mês, ano e ano bissexto", () => {
  expect(countDays({ startDate: "2027-03-10", endDate: "2027-04-03" })).toBe(24);
  expect(countDays({ startDate: "2028-02-28", endDate: "2028-03-01" })).toBe(2);
  expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
  expect(formatCalendarDate(today)).toBe("10/03/2027");
});

test("recusa data que não existe", () => {
  for (const value of ["2027-02-30", "2027-2-3", "10/03/2027", ""]) {
    expect(calendarDateSchema.safeParse(value).success, value).toBe(false);
  }
});

test.each([
  ["retirada hoje, 1 dia", "2027-03-10", "2027-03-11"],
  ["retirada no último dia aceito", "2027-05-09", "2027-05-10"],
  ["90 dias", "2027-03-10", "2027-06-08"],
])("CA-3 aceita: %s", (_name, startDate, endDate) => {
  expect(periodErrors({ startDate, endDate }, today)).toBeNull();
});

test.each([
  ["retirada ontem", "2027-03-09", "2027-03-12", { startDate: /10\/03\/2027 e 09\/05\/2027/ }],
  ["retirada longe demais", "2027-05-10", "2027-05-12", { startDate: /09\/05\/2027/ }],
  ["devolução no mesmo dia", "2027-03-10", "2027-03-10", { endDate: /depois do dia/ }],
  ["devolução antes", "2027-03-12", "2027-03-11", { endDate: /depois do dia/ }],
  ["91 dias", "2027-03-10", "2027-06-09", { endDate: /90 dias: devolução até 08\/06\/2027/ }],
])("CA-3 recusa no campo certo: %s", (_name, startDate, endDate, expected) => {
  const errors = periodErrors({ startDate, endDate }, today) ?? {};
  expect(Object.keys(errors)).toEqual(Object.keys(expected));
  for (const [field, pattern] of Object.entries(expected)) {
    expect(errors[field as keyof typeof errors]).toMatch(pattern);
  }
});
