import "dotenv/config";

import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";

import { pgPool } from "./config/database.js";
import { authRoutes } from "./routes/auth.routes.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { publicRoutes } from "./routes/public.routes.js";


const app = express();
const PORT = Number(process.env.PORT || 3000);

if (!process.env.SESSION_SECRET) throw new Error ("SESSION_SECRET não configurado.");
if (!process.env.FRONTEND_URL) throw new Error ("FRONTEND_URL não configurado.");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());