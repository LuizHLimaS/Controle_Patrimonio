import { prisma }  from "../config/database.js";

export async function getDashboardData() {
    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - 30);

    const [
        totalPatrimonios,
        totalSetores,
        totalUsuarios,
        totalMovimentacoes,
        atividadesRecentes
    ] = await prisma.$transaction([
        prisma.patrimonios.count({
            where: {
                deleted_at: null
            }
        }),

        prisma.setores.count(),
        
        prisma.users.count({
            where: {
                active: true
            }
        }),

        prisma.historico.count({
            where: {
                data_acao: {
                    gte: dataLimite,
                    lte: new Date()
                }
            }
        }),
        prisma.historico.findMany({
            where: {
                data_acao: {
                    gte: dataLimite,
                    lte: new Date()
                }
            },
            include: {
                patrimonio: {
                    select: {
                        cd_patrimonial: true,
                        descricao: true
                    }
                },
                user: {
                    select: {
                        username: true
                    }
                }
            },
            orderBy: {
                data_acao: "desc"
            },
            take: 10
        }),
    ]);

    return {
        indicadores: {
            totalPatrimonios,
            totalSetores,
            totalUsuarios,
            totalMovimentacoes
        },
        atividadesRecentes
    };
}