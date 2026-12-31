import { expect, test } from "vitest";
import { formatCents } from "./money";

test("mostra centavos como reais no padrão brasileiro", () => {
  expect(formatCents(175000)).toBe("R$\u00a01.750,00");
});
