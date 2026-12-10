import { z } from "zod";

export const createPatrimonioSchema = z.object({
    cd_patrimonial: z.coerce.number().int().positive(),

    descricao: z.string().trim().nullable().optional(),

    setor_id: z.coerce.number().int("O setor deve ser um número inteiro.").positive("Selecione um setor válido."),

    situacao: z.string().trim().min(1, "A situação é obrigatória."),

    data_movimentacao: z.coerce.date().nullable().optional(),

    observacao: z.string().trim().nullable().optional()
});

export type CreatePatrimonioInput = z.infer<typeof createPatrimonioSchema>;