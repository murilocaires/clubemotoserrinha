import { expect, test } from "vitest";
import { readPeriod, validateBooking } from "./booking-fields";

const today = "2027-03-10";
const valid = { startDate: today, endDate: "2027-03-15", name: "Ana", phone: "(75) 90000-0000" };
const invalidFields = (change: Partial<typeof valid>) =>
  Object.keys(validateBooking({ ...valid, ...change }, today));

test("aceita dados válidos e aponta só o campo com problema", () => {
  expect(invalidFields({})).toEqual([]);
  expect(invalidFields({ phone: "+55 75 90000-0000" })).toEqual([]);
  expect(invalidFields({ phone: "7532610000" })).toEqual(["phone"]);
  expect(invalidFields({ name: "  " })).toEqual(["name"]);
  expect(invalidFields({ endDate: "" })).toEqual(["endDate"]);
  expect(invalidFields({ startDate: "2027-05-10", endDate: "" })).toEqual(["startDate", "endDate"]);
  expect(invalidFields({ endDate: "2027-06-09" })).toEqual(["endDate"]);
});

test("ignora no endereço da página o que não é data", () => {
  const params = new URLSearchParams("retirada=2027-02-30&devolucao=2027-03-15");
  expect(readPeriod(params)).toEqual({ startDate: "", endDate: "2027-03-15" });
});
