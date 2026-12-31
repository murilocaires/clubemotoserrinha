-- CreateTable
CREATE TABLE "Photo" (
    "id" UUID NOT NULL,
    "modelId" UUID NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Photo_modelId_key" ON "Photo"("modelId");

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "BikeModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
