
import QRCode from "qrcode";
import { prisma } from "../config/database.js";

export async function gerarQrCodePatrimonio(id: number) {
  const patrimonio = await prisma.patrimonios.findFirst({
    where: {
      id,
      deleted_at: null,
    },
    select: {
      id: true,
      public_id: true,
      cd_patrimonial: true,
    },
  });

  if (!patrimonio) {
    throw new Error("PATRIMONIO_NOT_FOUND");
  }

  if (!patrimonio.public_id) {
    throw new Error("PATRIMONIO_WITHOUT_PUBLIC_ID");
  }

  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    throw new Error("FRONTEND_URL_NOT_CONFIGURED");
  }

  const url = `${frontendUrl}/patrimonios/${patrimonio.public_id}`;

  const qrCode = await QRCode.toBuffer(url, {
    type: "png",
    width: 500,
    margin: 2,
    errorCorrectionLevel: "H",
  });

  return {
    qrCode,
    patrimonio,
  };
}
