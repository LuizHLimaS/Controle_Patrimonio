/*
  Warnings:

  - A unique constraint covering the columns `[public_id]` on the table `Patrimonios` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Patrimonios" ADD COLUMN     "public_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Patrimonios_public_id_key" ON "Patrimonios"("public_id");
