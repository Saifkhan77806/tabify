-- CreateTable
CREATE TABLE "product_hsn" (
    "id" SERIAL NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "hsn_code" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_hsn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_hsn_normalized_name_key" ON "product_hsn"("normalized_name");

