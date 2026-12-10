import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../src/config/database.js";

async function main() {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    const name = process.env.BOOTSTRAP_ADMIN_NAME;

    if (!email || !password || !name) {
        throw new Error("Informe as variáveis de ambiente BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD e BOOTSTRAP_ADMIN_NAME.");
    }

    if (password.length < 12) {
        throw new Error("A senha deve ter pelo menos 12 caracteres.");
    }

    const existing = await prisma.users.findUnique({
        where: { email }
    });
    
    if (existing) {
        throw new Error("Email já atribuído a outro usuário.");
    }

    const hashedPassword = await argon2.hash(password, {
        type: argon2.argon2id
    });

    const user = await prisma.users.create({
        data: {
            username: name,
            email: email,
            password: hashedPassword,
            role: "ADMIN"
        }
    });
    
    console.log(`Administrador criado: ${user.email}`);
}
main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect()
    })