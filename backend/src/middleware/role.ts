import { Request, Response, NextFunction } from "express";

// Rol simple por header `x-role` (el front lo envía según el selector de rol).
// Mejora sugerida: reemplazar por JWT.
export function attachRole(req: Request, _res: Response, next: NextFunction) {
  (req as any).role = req.header("x-role") === "admin" ? "admin" : "user";
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req as any).role !== "admin") {
    return res.status(403).json({ error: "Solo un administrador puede hacer esto" });
  }
  next();
}
