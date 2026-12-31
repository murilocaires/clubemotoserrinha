import { createDatabase } from "@clube/db";
import { afterAll, expect, test } from "vitest";
import { TEST_DATABASE_URL } from "./database.ts";
import { bookingRow, createModel } from "./support.ts";

const db = createDatabase(TEST_DATABASE_URL);
afterAll(() => db.$disconnect());

const day = (date: string) => new Date(`${date}T00:00:00Z`);

async function modelWithBike() {
  const model = await createModel(db);
  const [bike] = model.bikes;
  if (!bike) throw new Error("modelo de teste sem unidade");
  return { modelId: model.id, bikeId: bike.id };
}

test("não confirma a moto já ocupada no período, nem com duas confirmações simultâneas", async () => {
  const { modelId, bikeId } = await modelWithBike();
  const confirm = () =>
    db.booking.create({ data: { ...bookingRow(modelId), bikeId, status: "CONFIRMED" } });
  const results = await Promise.allSettled([confirm(), confirm(), confirm()]);
  const failures = results.filter((result) => result.status === "rejected");
  expect(failures).toHaveLength(2);
  for (const { reason } of failures) expect(String(reason)).toContain("Booking_no_overlap");
});

test("aceita retirada no dia da devolução anterior e pedidos cancelados no mesmo período", async () => {
  const { modelId, bikeId } = await modelWithBike();
  const row = () => ({ ...bookingRow(modelId), bikeId });
  await db.booking.create({ data: { ...row(), status: "ACTIVE" } });
  await db.booking.create({ data: { ...row(), status: "CANCELLED" } });
  await db.booking.create({
    data: {
      ...row(),
      status: "CONFIRMED",
      startDate: day("2027-03-15"),
      endDate: day("2027-03-20"),
    },
  });
  expect(await db.booking.count({ where: { bikeId } })).toBe(3);
});

test.each(["CONFIRMED", "ACTIVE", "COMPLETED"] as const)(
  "o banco recusa reserva %s sem unidade",
  async (status) => {
    const { modelId } = await modelWithBike();
    await expect(db.booking.create({ data: { ...bookingRow(modelId), status } })).rejects.toThrow(
      /Booking_bike_assigned/,
    );
  },
);

test("o banco recusa unidade de outro modelo", async () => {
  const { modelId } = await modelWithBike();
  const { bikeId } = await modelWithBike();
  await expect(
    db.booking.create({ data: { ...bookingRow(modelId), bikeId, status: "CONFIRMED" } }),
  ).rejects.toMatchObject({ code: "P2003" });
});

test.each([
  ["devolução no dia da retirada", { endDate: day("2027-03-10") }, /Booking_period_valid/],
  ["total que não fecha com a composição", { totalCents: 29999 }, /Booking_quote_valid/],
  ["pacotes que não cobrem os dias", { dailies: 4, totalCents: 24000 }, /Booking_quote_valid/],
  ["semana sem preço de semana", { weeks: 1 }, /Booking_quote_valid/],
])("o banco recusa %s", async (_, changes, constraint) => {
  const { modelId } = await modelWithBike();
  await expect(db.booking.create({ data: { ...bookingRow(modelId), ...changes } })).rejects.toThrow(
    constraint,
  );
});
