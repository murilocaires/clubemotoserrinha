import type { AdminBooking } from "@clube/contracts";
import { expect, test } from "vitest";
import { formatMoment, formatPhone } from "./format";
import { whatsappLink } from "./whatsapp";

const booking: AdminBooking = {
  id: "0190a1b2-0000-7000-8000-000000000000",
  code: "ABCD2345",
  status: "CONFIRMED",
  modelName: "Honda Pop 110i",
  plate: "TST0A00",
  startDate: "2027-03-10",
  endDate: "2027-03-15",
  totalCents: 30000,
  customerName: "Ana & Bia Souza",
  customerPhone: "+5575900000000",
  isLate: false,
  isExpired: false,
  createdAt: "2027-03-10T01:30:00.000Z",
};

test("a conversa leva o número com país e a mensagem da situação", () => {
  const link = new URL(whatsappLink(booking) ?? "");
  expect(link.pathname).toBe("/5575900000000");
  expect(link.searchParams.get("text")).toBe(
    "Olá, Ana! Aqui é da Clube. Sua reserva está confirmada: Honda Pop 110i, de 10/03/2027 a 15/03/2027 (pedido ABCD2345).",
  );
});

test("sem contato não há conversa", () => {
  expect(whatsappLink({ ...booking, customerName: null, customerPhone: null })).toBeNull();
});

test("telefone e horário aparecem como a equipe lê, na hora de Serrinha", () => {
  expect(formatPhone("+5575912345678")).toBe("(75) 91234-5678");
  expect(formatMoment("2027-03-11T01:30:00Z")).toBe("10/03/2027, 22:30");
});
