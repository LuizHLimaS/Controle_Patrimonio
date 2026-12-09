import type { Request, Response, NextFunction } from "express";

export function requireAdmin(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!req.session?.userid || req.session.role !== "ADMIN"){
        return res.status(401).json({
            message: "Autenticação administrativa necessária."
        });
    }
    next();
}