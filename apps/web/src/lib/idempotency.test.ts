import { expect, test } from "vitest";
import { createIdempotencyKeys } from "./idempotency";

const booking = {
  bikeModelSlug: "moto",
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  name: "Ana",
  phone: "+5575900000000",
  expectedTotalCents: 30000,
};

function countingKeys() {
  let count = 0;
  return createIdempotencyKeys(() => `chave-${++count}`);
}

test("repete a chave enquanto os dados são os mesmos", () => {
  const keys = countingKeys();
  expect(keys.keyFor(booking)).toBe("chave-1");
  expect(keys.keyFor({ ...booking })).toBe("chave-1");
});

test.each([
  { endDate: "2027-03-16" },
  { name: "Bia" },
  { phone: "+5575911111111" },
  { expectedTotalCents: 32500 },
])("troca a chave quando muda %o", (change) => {
  const keys = countingKeys();
  keys.keyFor(booking);
  expect(keys.keyFor({ ...booking, ...change })).toBe("chave-2");
});

test("gera outra chave para os mesmos dados depois de uma recusa", () => {
  const keys = countingKeys();
  keys.keyFor(booking);
  keys.discard();
  expect(keys.keyFor(booking)).toBe("chave-2");
});
