-- CreateEnum
CREATE TYPE "BikeStatus" AS ENUM ('AVAILABLE', 'MAINTENANCE', 'INACTIVE');

-- CreateTable
CREATE TABLE "BikeModel" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dailyCents" INTEGER NOT NULL,
    "weeklyCents" INTEGER NOT NULL,
    "monthlyCents" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "BikeModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bike" (
    "id" UUID NOT NULL,
    "modelId" UUID NOT NULL,
    "plate" TEXT NOT NULL,
    "status" "BikeStatus" NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "Bike_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BikeModel_slug_key" ON "BikeModel"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Bike_plate_key" ON "Bike"("plate");

-- CreateIndex
CREATE INDEX "Bike_modelId_idx" ON "Bike"("modelId");

-- AddForeignKey
ALTER TABLE "Bike" ADD CONSTRAINT "Bike_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "BikeModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Escrito à mão: o Prisma não expressa CHECK.
ALTER TABLE "BikeModel" ADD CONSTRAINT "BikeModel_rates_positive"
  CHECK ("dailyCents" > 0 AND "weeklyCents" > 0 AND "monthlyCents" > 0);
