import "express-session";

declare module "express-session" {
  interface SessionData {
    userid: number;
    role?: "ADMIN" | "SUPER_ADMIN";
  }
}