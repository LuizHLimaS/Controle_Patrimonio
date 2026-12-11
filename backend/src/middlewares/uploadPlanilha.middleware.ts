import multer from "multer";
import ExcelJS from "exceljs";
import path from "path";
import type { Request, Response, NextFunction } from "express";

const storage = multer.memoryStorage();

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1
  },

  fileFilter: (_req, file, callback) => {
    const extensao = path.extname(file.originalname).toLowerCase();

    if (extensao !== ".xlsx") {
      return callback(
        new Error("Formato inválido. Envie uma planilha .xlsx.")
      );
    }

    callback(null, true);
  }
});

export function uploadPlanilha(
  req: Request,
  res: Response,
  next: NextFunction
) {
  upload.single("arquivo")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          message: "A planilha não pode ultrapassar 5 MB."
        });
      }

      return res.status(400).json({
        message: "Erro ao receber o arquivo.",
        error: error.message
      });
    }

    if (error) {
      return res.status(400).json({
        message: error.message
      });
    }

    next();
  });
}