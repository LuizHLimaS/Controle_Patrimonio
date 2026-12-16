import {z} from "zod";
import type { Request, Response } from "express";
import { authenticateAdmin } from "../services/auth.service.js";
import { prisma } from "../config/database.js";

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128)
});

export async function login(req: Request, res: Response) {
    try{
        const parsed =  loginSchema.safeParse(req.body);
        
        if (!parsed.success) {
            return res.status(400).json({
                message: "Dados de login inválidos.",
            });
        }
        const user = await authenticateAdmin(
        parsed.data.email, 
        parsed.data.password
    );

    if (!user) {
        return res.status(401).json({
            message: "Credenciais inválidas."
        });
    }
    
    await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) reject(err);
            else resolve();        
        });
    });
    
    req.session.userid = user.id;
    req.session.role = user.role;

    return res.json({
        message: "Login realizado com sucesso.",
        user
    });
    } catch (err) {
        console.error("Erro ao realizar login:", err);
        return res.status(500).json({
            message: "Erro interno do servidor."
        });
    }
}

export function logout(req: Request, res: Response) {
    req.session.destroy((err) => {
        if (err) 
            return res.status(500).json({
                message: "Não foi possivel encerrar a sessão."
            });
    res.clearCookie("patrimonio.sid", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.json({
        message: "Logout realizado com sucesso."
    })
});
}

export async function me(req: Request, res: Response) {
    try {

        const userId = req.session.userid;

        if (!userId){
            return res.status(401).json({
                message: "Sessão inválida."
            });
        }

        const user = await prisma.users.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true,
                email: true,
                role: true,
                active: true
            }
        });

        if (!user || !user.active) {
            return res.status(401).json({
                message: "Sessão inválida ou usuário inativo."
            });
        }

        return res.json({
            authenticated: true,
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error("Erro ao verificar sessão:", err);

        return res.status(500).json({
            message: "Erro interno do servidor."
        });
    }
}
