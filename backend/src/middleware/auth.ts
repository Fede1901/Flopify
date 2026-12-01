import "dotenv/config";
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

export const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-cambiar-en-produccion";

export interface AuthUser { id: string; email: string; role: "admin" | "user" }

export const signToken = (u: AuthUser) =>
  jwt.sign({ sub: u.id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: "7d" });

// Lee `Authorization: Bearer <token>` y deja el usuario en req.user.
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    const p: any = jwt.verify(token, JWT_SECRET);
    (req as any).user = { id: p.sub, email: p.email, role: p.role } as AuthUser;
    next();
  } catch {
    res.status(401).json({ error: "Sesión inválida o expirada" });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req as any).user?.role !== "admin") {
    return res.status(403).json({ error: "Solo un administrador puede hacer esto" });
  }
  next();
}
