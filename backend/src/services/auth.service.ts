import argon2 from "argon2";
import { prisma } from "../config/database.js";

export async function authenticateAdmin(
    email:string,
    password:string
) {
    const user = await prisma.users.findUnique({
        where: {email}
    });

    if (!user || !user.active) {
        return null;
    }
    const validPassword = await argon2.verify(
        user.password, 
        password
    );
    if (!validPassword) {
        return null;
    }
    return {
        id: user.id,
        email: user.email,
        role: user.role
    }
    
}