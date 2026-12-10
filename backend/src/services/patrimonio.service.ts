import { prisma } from "../config/database.js";
import type { CreatePatrimonioInput } from "../validators/patrimonio.validator.js";

export async function createPatrimonio(
    data: CreatePatrimonioInput,
    userId: number
) {
    const setor = await prisma.setores.findUnique({
        where: {
            id: data.setor_id
        }
    });

    if (!setor) {
        throw new Error("SETOR_NOT_FOUND");
    }

    const patrimonio = await prisma.$transaction(async (tx) => {
        const novoPatrimonio = await tx.patrimonios.create({
            data: {
                cd_patrimonial: data.cd_patrimonial,
                descricao: data.descricao ?? null,
                setor_id: data.setor_id,
                situacao: data.situacao,
                data_movimentacao: data.data_movimentacao ?? null,
                observacao: data.observacao ?? null
            },
            include: {
                setor: true
            }
        });

        await tx.historico.create({
            data: {
                patrimonio_id: novoPatrimonio.id,
                user_id: userId,
                acao: "CADASTRO",
                data_acao: new Date(),
                observacao: "Cadastro inicial do patrimônio."
            }
        });
        
        return novoPatrimonio;
});

return patrimonio;
}