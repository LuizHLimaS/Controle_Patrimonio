import { z } from "zod";

export const ListPatrimoniosSchema = z.object({
  page: z.preprocess(
    (value) => value === undefined || value === "" ? 1 : value,
    z.coerce.number().int().min(1)
  ),

  limit: z.preprocess(
    (value) => value === undefined || value === "" ? 10 : value,
    z.coerce.number().int().min(1).max(100)
  ),

  cd_patrimonial: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.coerce.number().int().positive().optional()
  ),

  descricao: z.preprocess(
    (value) => typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
    z.string().trim().min(1).optional()
  ),

  setor_id: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.coerce.number().int().positive().optional()
  ),

  situacao: z.preprocess(
    (value) => typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
    z.string().trim().min(1).optional()
  )
});

export type ListPatrimoniosInput = z.infer<typeof ListPatrimoniosSchema>;

export const createPatrimonioSchema = z.object({
    cd_patrimonial: z.coerce.number().int().positive(),

    descricao: z.string().trim().min(1, "A descrição é obrigatória."),

    setor_id: z.coerce.number().int("O setor deve ser um número inteiro.").positive("Selecione um setor válido."),

    situacao: z.string().trim().min(1, "A situação é obrigatória."),

    data_movimentacao: z.coerce.date().nullable().optional(),

    observacao: z.string().trim().nullable().optional()
});

export type CreatePatrimonioInput = z.infer<typeof createPatrimonioSchema>;

export const updatePatrimonioSchema = z.object({
  cd_patrimonial: z.coerce.number().int().positive(),

  descricao: z.string().trim().min(1, "A descrição é obrigatória."),

  setor_id: z.coerce.number().int().positive(),

  situacao: z.string().trim().min(1),

  data_movimentacao: z.coerce.date().nullable().optional(),

  observacao: z.string().trim().nullable().optional()
});

export type UpdatePatrimonioInput = z.infer<
  typeof updatePatrimonioSchema
>;