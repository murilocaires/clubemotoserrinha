import { expect, test } from "vitest";
import {
  BOOKING_CODE_ALPHABET,
  BOOKING_CODE_LENGTH,
  bookingReceiptSchema,
  type CreateBookingInput,
  createBookingSchema,
  mobilePhoneSchema,
} from "./index.ts";

const valid: CreateBookingInput = {
  idempotencyKey: "3f0c1f5e-8a52-4a57-9d5b-0a3f5c1e7b11",
  bikeModelSlug: "exemplo-110",
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  name: "  Pessoa Fictícia ",
  phone: "(75) 90000-0000",
  expectedTotalCents: 30000,
};

test.each([
  "(75) 90000-0000",
  "+55 75 90000-0000",
  "75900000000",
  "5575900000000",
  "+5575900000000",
])("CA-7 aceita %s e grava sempre igual", (value) => {
  expect(mobilePhoneSchema.parse(value)).toBe("+5575900000000");
});

test("não confunde o DDD 55 com o código do país", () => {
  expect(mobilePhoneSchema.parse("(55) 90000-0000")).toBe("+5555900000000");
});

test.each(["", "90000-0000", "(75) 3261-0000", "(05) 90000-0000", "+1 75 90000-0000", "abc"])(
  "CA-7 recusa %s explicando o formato",
  (value) => {
    const result = mobilePhoneSchema.safeParse(value);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "Digite o WhatsApp com DDD, como (75) 90000-0000.",
    ]);
  },
);

test("limpa o nome e recusa nome vazio ou com caractere de controle", () => {
  expect(createBookingSchema.parse(valid).name).toBe("Pessoa Fictícia");
  const empty = createBookingSchema.safeParse({ ...valid, name: "   " });
  expect(empty.error?.issues).toMatchObject([{ path: ["name"], message: "Digite seu nome." }]);
  expect(createBookingSchema.safeParse({ ...valid, name: "a\u0000b" }).success).toBe(false);
});

test("a resposta do pedido descarta nome e telefone", () => {
  const receipt = {
    code: BOOKING_CODE_ALPHABET.slice(-BOOKING_CODE_LENGTH),
    bikeModel: { slug: "exemplo-110", name: "Moto Exemplo 110" },
    startDate: "2027-03-10",
    endDate: "2027-03-15",
    totalCents: 30000,
    inAccount: false,
  };
  expect(bookingReceiptSchema.parse({ ...receipt, name: "x", phone: "y" })).toEqual(receipt);
});

test("todo caractere do alfabeto cabe no código", () => {
  expect(BOOKING_CODE_ALPHABET).toHaveLength(32);
  const code = bookingReceiptSchema.shape.code;
  for (const char of BOOKING_CODE_ALPHABET) {
    expect(code.safeParse(char.repeat(BOOKING_CODE_LENGTH)).success, char).toBe(true);
  }
});
