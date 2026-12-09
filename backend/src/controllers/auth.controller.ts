import {z} from "zod";
import type { Request, Response } from "express";
import { authenticateAdmin } from "../services/auth.service.js";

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
    req.session.role = "ADMIN";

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

export function me(req: Request, res: Response) {
    return res.json({
        authenticated: true,
        userId: req.session.userid,
        role: req.session.role
    });
}
