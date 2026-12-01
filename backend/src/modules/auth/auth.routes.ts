import { Router } from "express";
import { MongoRepository } from "typeorm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { User } from "../../entities/User";
import { authenticate, signToken } from "../../middleware/auth";

const email = z.string().trim().toLowerCase().email("Ingresá un email válido");
const registerSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(60),
  email,
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres").max(100),
});
const loginSchema = z.object({ email, password: z.string().min(1, "Ingresá tu contraseña") });

const publicUser = (u: User) => ({ id: u.id.toString(), email: u.email, nombre: u.nombre, role: u.role });
const session = (u: User) => ({
  token: signToken({ id: u.id.toString(), email: u.email, role: u.role }),
  user: publicUser(u),
});

export function authRoutes(users: MongoRepository<User>) {
  const router = Router();

  // El registro siempre crea usuarios con rol "user". Los admin se crean en el seed.
  router.post("/register", async (req, res) => {
    const data = registerSchema.parse(req.body);
    if (await users.findOneBy({ email: data.email })) {
      return res.status(409).json({ error: "Ese email ya está registrado" });
    }
    const user = await users.save({
      nombre: data.nombre, email: data.email, role: "user",
      passwordHash: await bcrypt.hash(data.password, 10),
    });
    res.status(201).json(session(user));
  });

  router.post("/login", async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await users.findOneBy({ email: data.email });
    // Mismo mensaje para email inexistente o clave incorrecta (no revela cuál falló)
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }
    res.json(session(user));
  });

  router.get("/me", authenticate, async (req, res) => {
    const user = await users.findOneBy({ _id: new ObjectId((req as any).user.id) } as any);
    user ? res.json(publicUser(user)) : res.status(401).json({ error: "Usuario inexistente" });
  });

  return router;
}
