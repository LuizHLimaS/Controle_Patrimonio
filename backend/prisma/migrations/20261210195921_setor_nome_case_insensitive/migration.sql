/*
  Warnings:

  - You are about to drop the `user_sessions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "user_sessions";
CREATE UNIQUE INDEX "Setores_nome_lower_key"
ON "Setores" (LOWER("nome"));