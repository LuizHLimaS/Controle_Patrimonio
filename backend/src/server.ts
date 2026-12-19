import "dotenv/config";

import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { patrimonioRoutes } from "./routes/patrimonio.routes.js";
import { prisma } from "./config/database.js";
import { bootstrapSuperAdmin } from "./services/bootstrap.service.js";
import { pgPool } from "./config/database.js";
import { authRoutes } from "./routes/auth.routes.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { publicRoutes } from "./routes/public.routes.js";
import { setorRoutes } from "./routes/setor.routes.js";

import { dashboardRoutes } from "./routes/dashboard.routes.js";
import { usersRoutes } from "./routes/users.routes.js";


const app = express();
const PORT = Number(process.env.PORT || 3000);

if (!process.env.SESSION_SECRET) throw new Error ("SESSION_SECRET não configurado.");
if (!process.env.FRONTEND_URL) throw new Error ("FRONTEND_URL não configurado.");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
}));

app.use(express.json({limit: "100kb"}));

const pgSession = connectPgSimple(session);

app.use(session({
    name: "patrimonio.sid",
    store: new pgSession({
        pool: pgPool,
        tableName: "user_sessions",
        createTableIfMissing: true,
        pruneSessionInterval: 15 * 60,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 8 * 60 * 60 * 1000,
        path: "/",
    }
}));

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Muitas tentativas de login. Tente novamente em 15 minutos.",
    },
});

const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Muitas solicitações de recuperação. Tente novamente em 15 minutos.",
    },
});

const verifyResetTokenLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Muitas tentativas de verificação. Tente novamente em 15 minutos.",
    },
});

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Muitas tentativas de redefinição. Tente novamente em 15 minutos.",
    },
});

app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/forgot-password", forgotPasswordLimiter);
app.use("/api/auth/verify-reset-token", verifyResetTokenLimiter);
app.use("/api/auth/reset-password", resetPasswordLimiter);

app.use((req, res, next) => {
    const unsafeMethods = ["POST", "PUT", "PATCH", "DELETE"];

    if (!unsafeMethods.includes(req.method)) {
        return next();
    }

    const origin = req.get("origin");

    if (!origin) {
        return next();
    }

    if (origin !== process.env.FRONTEND_URL) {
        return res.status(403).json({message: "Origem da requisição não autorizada."});
    }
    next();
});

app.use("/api/auth", authRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/admin/patrimonios", patrimonioRoutes);
app.use("/api/admin/setores", setorRoutes);

app.get("/api/health", (_req, res) => {
    res.status(200).json({status: "ok"});
});

app.use("/api/admin/usuarios", usersRoutes);

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Conexão com o banco de dados estabelecida.");

    await bootstrapSuperAdmin();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`API disponível na porta http://0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error("Erro ao inicializar o servidor:", error);

    await prisma.$disconnect();

    process.exit(1);
  }
}

void startServer();

