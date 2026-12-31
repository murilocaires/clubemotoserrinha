-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'DECLINED', 'CANCELLED');

-- AlterTable
ALTER TABLE "BikeModel" ALTER COLUMN "weeklyCents" DROP NOT NULL,
ALTER COLUMN "monthlyCents" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Booking" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "idempotencyKey" UUID NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "modelId" UUID NOT NULL,
    "bikeId" UUID,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "dailyCents" INTEGER NOT NULL,
    "weeklyCents" INTEGER,
    "monthlyCents" INTEGER,
    "dailies" INTEGER NOT NULL,
    "weeks" INTEGER NOT NULL,
    "months" INTEGER NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "ipHash" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Booking_code_key" ON "Booking"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_idempotencyKey_key" ON "Booking"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Booking_modelId_idx" ON "Booking"("modelId");

-- CreateIndex
CREATE INDEX "Booking_customerPhone_createdAt_idx" ON "Booking"("customerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "Booking_ipHash_createdAt_idx" ON "Booking"("ipHash", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Bike_id_modelId_key" ON "Bike"("id", "modelId");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "BikeModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_bikeId_modelId_fkey" FOREIGN KEY ("bikeId", "modelId") REFERENCES "Bike"("id", "modelId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Escrito à mão: o Prisma não expressa CHECK nem exclusão.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- "Booking_bike_assigned": sem ela, uma reserva confirmada sem unidade escaparia da exclusão,
-- porque nulo nunca conflita. "Booking_no_overlap" é quem impede dupla locação (RP-05).
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_period_valid" CHECK ("endDate" > "startDate"),
  ADD CONSTRAINT "Booking_bike_assigned"
    CHECK (status NOT IN ('CONFIRMED', 'ACTIVE', 'COMPLETED') OR "bikeId" IS NOT NULL),
  ADD CONSTRAINT "Booking_quote_valid" CHECK (
    "dailyCents" > 0 AND dailies >= 0 AND weeks >= 0 AND months >= 0 AND "totalCents" > 0
    AND ("weeklyCents" IS NOT NULL OR weeks = 0)
    AND ("monthlyCents" IS NOT NULL OR months = 0)
    AND "totalCents" = dailies * "dailyCents" + weeks * COALESCE("weeklyCents", 0)
                     + months * COALESCE("monthlyCents", 0)
    AND dailies + weeks * 7 + months * 30 >= "endDate" - "startDate"
  ),
  ADD CONSTRAINT "Booking_no_overlap"
    EXCLUDE USING gist ("bikeId" WITH =, daterange("startDate", "endDate", '[)') WITH &&)
    WHERE (status IN ('CONFIRMED', 'ACTIVE'));
