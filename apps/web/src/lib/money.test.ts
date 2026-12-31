import { expect, test } from "vitest";
import { centsToInput, formatCents, parseReais } from "./money";

test("mostra centavos como reais no padrão brasileiro", () => {
  expect(formatCents(175000)).toBe("R$\u00a01.750,00");
});

test.each([
  ["85", 8500],
  ["85,5", 8550],
  [" R$ 1.650,00 ", 165_000],
  ["1650", 165_000],
  ["0,99", 99],
  ["85.50", null],
  ["1.65,00", null],
  ["-85", null],
  ["8,555", null],
  ["oitenta", null],
  ["", null],
])("o preço digitado %j vira %j centavos", (text, cents) => {
  expect(parseReais(text)).toBe(cents);
});

test("o preço salvo volta ao campo como pode ser digitado", () => {
  expect(centsToInput(165_050)).toBe("1650,50");
  expect(parseReais(centsToInput(165_050))).toBe(165_050);
  expect(centsToInput(null)).toBe("");
});
