-- CreateTable
CREATE TABLE "Patrimonios" (
    "id" SERIAL NOT NULL,
    "cd_patrimonial" INTEGER NOT NULL,
    "descricao" TEXT,
    "setor_id" INTEGER NOT NULL,
    "data_movimentacao" TIMESTAMP(3) NOT NULL,
    "situacao" TEXT NOT NULL,
    "observacao" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Patrimonios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setores" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,

    CONSTRAINT "Setores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Users" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Historico" (
    "id" SERIAL NOT NULL,
    "patrimonio_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "data_acao" TIMESTAMP(3) NOT NULL,
    "observacao" TEXT,

    CONSTRAINT "Historico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Patrimonios_cd_patrimonial_key" ON "Patrimonios"("cd_patrimonial");

-- CreateIndex
CREATE UNIQUE INDEX "Users_username_key" ON "Users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");

-- AddForeignKey
ALTER TABLE "Patrimonios" ADD CONSTRAINT "Patrimonios_setor_id_fkey" FOREIGN KEY ("setor_id") REFERENCES "Setores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historico" ADD CONSTRAINT "Historico_patrimonio_id_fkey" FOREIGN KEY ("patrimonio_id") REFERENCES "Patrimonios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historico" ADD CONSTRAINT "Historico_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
