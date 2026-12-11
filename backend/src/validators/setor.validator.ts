
import { z } from "zod";

export const createSetorSchema = z.object({
  nome: z.string().trim().min(2, "O nome deve possuir pelo menos 2 caracteres.").max(100, "O nome deve possuir no máximo 100 caracteres."),

  descricao: z.string().trim().max(255, "A descrição deve possuir no máximo 255 caracteres.").nullable().optional()
});

export type CreateSetorInput = z.infer<
  typeof createSetorSchema
>;


export const updateSetorSchema = z.object({
  nome: z.string().trim().min(2, "O nome deve possuir pelo menos 2 caracteres.").max(100, "O nome deve possuir no máximo 100 caracteres."),

  descricao: z.string().trim().max(255, "A descrição deve possuir no máximo 255 caracteres.").nullable().optional()
});

export type UpdateSetorInput = z.infer<
  typeof updateSetorSchema
>;
