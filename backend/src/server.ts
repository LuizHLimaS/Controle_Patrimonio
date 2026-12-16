import "dotenv/config";

import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { patrimonioRoutes } from "./routes/patrimonio.routes.js";
import { pgPool } from "./config/database.js";
import { authRoutes } from "./routes/auth.routes.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { publicRoutes } from "./routes/public.routes.js";
import { setorRoutes } from "./routes/setor.routes.js";

import { dashboardRoutes } from "./routes/dashboard.routes.js";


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
});

app.use("/api/auth/login", loginLimiter);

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

app.listen(PORT, "0.0.0.0", () => {
    console.log(`API disponivel na porta ${PORT}`);
});

