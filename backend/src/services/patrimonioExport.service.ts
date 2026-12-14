
import ExcelJS from "exceljs";
import { Buffer } from "node:buffer";
import { prisma } from "../config/database.js";

export async function exportarPatrimoniosExcel(): Promise<Buffer> {
  const patrimonios = await prisma.patrimonios.findMany({
    include: {
      setor: {
        select: {
          nome: true,
        },
      },
    },
    orderBy: {
      cd_patrimonial: "asc",
    },
  });

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "Controle Patrimonial";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("Patrimônios");

  worksheet.columns = [
    { header: "cd_patrimonial", key: "cd_patrimonial", width: 20 },
    { header: "descricao", key: "descricao", width: 45 },
    { header: "setor", key: "setor", width: 25 },
    { header: "situacao", key: "situacao", width: 20 },
    { header: "data_movimentacao", key: "data_movimentacao", width: 22 },
    { header: "observacao", key: "observacao", width: 45 },
    { header: "status_cadastro", key: "status_cadastro", width: 20 },
  ];

  for (const patrimonio of patrimonios) {
    worksheet.addRow({
      cd_patrimonial: patrimonio.cd_patrimonial,
      descricao: patrimonio.descricao,
      setor: patrimonio.setor.nome,
      situacao: patrimonio.situacao,
      data_movimentacao: patrimonio.data_movimentacao,
      observacao: patrimonio.observacao,
      status_cadastro: patrimonio.deleted_at ? "Inativo" : "Ativo",
    });
  }

  worksheet.getRow(1).font = {
    bold: true,
  };

  worksheet.getRow(1).alignment = {
    vertical: "middle",
    horizontal: "center",
  };

  worksheet.getColumn("data_movimentacao").numFmt = "dd/mm/yyyy";

  worksheet.views = [
    {
      state: "frozen",
      ySplit: 1,
    },
  ];

  worksheet.autoFilter = {
    from: "A1",
    to: "G1",
  };

  const arquivo = await workbook.xlsx.writeBuffer();

  return Buffer.from(arquivo);
}
