import type { AuditEntry } from "@clube/contracts";
import { expect, test } from "vitest";
import { describeChanges, describeEntry } from "./audit";

const entry = (changes: Partial<AuditEntry>): AuditEntry => ({
  id: "1",
  userName: "Equipe",
  entity: "BIKE_MODEL",
  entityId: "2",
  action: "update",
  subject: "Honda CG 160",
  exists: true,
  before: {},
  after: {},
  createdAt: "2027-03-10T12:00:00.000Z",
  ...changes,
});

test("mostra só o que mudou, com preço em reais", () => {
  const change = entry({
    before: { name: "Honda CG 160", dailyCents: 8000, weeklyCents: 47000, isActive: false },
    after: { name: "Honda CG 160", dailyCents: 8500, weeklyCents: null, isActive: true },
  });
  expect(describeEntry(change)).toBe("Alterou modelo Honda CG 160");
  expect(describeChanges(change).map((line) => line.replace(/\s/g, " "))).toEqual([
    "Dia: R$ 80,00 → R$ 85,00",
    "Semana: R$ 470,00 → vazio",
    "No site: não → sim",
  ]);
});

test("no pedido, mostra a situação e a placa", () => {
  const change = entry({
    entity: "BOOKING",
    action: "confirm",
    subject: "ABCD2345",
    before: { status: "PENDING" },
    after: { status: "CONFIRMED", plate: "TST1X01" },
  });
  expect(describeEntry(change)).toBe("Confirmou pedido ABCD2345");
  expect(describeChanges(change)).toEqual([
    "Situação: Aguardando resposta → Confirmada",
    "Placa: TST1X01",
  ]);
});
