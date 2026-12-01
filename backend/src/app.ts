import "express-async-errors";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { ZodError } from "zod";
import { AppDataSource } from "./config/data-source";
import { Song } from "./entities/Song";
import { Playlist } from "./entities/Playlist";
import { UPLOADS_DIR } from "./middleware/upload";
import { User } from "./entities/User";
import { authenticate } from "./middleware/auth";
import { authRoutes } from "./modules/auth/auth.routes";
import { songRoutes } from "./modules/songs/song.routes";
import { playlistRoutes } from "./modules/playlists/playlist.routes";

export function createApp() {
  const app = express();
  app.use(cors(), express.json());

  app.use("/uploads", express.static(UPLOADS_DIR)); // soporta Range: permite adelantar el audio
  const songRepo = AppDataSource.getMongoRepository(Song);
  const playlistRepo = AppDataSource.getMongoRepository(Playlist);
  const userRepo = AppDataSource.getMongoRepository(User);
  app.use("/auth", authRoutes(userRepo)); // público: registro y login
  app.use("/songs", authenticate, songRoutes(songRepo, playlistRepo));
  app.use("/playlists", authenticate, playlistRoutes(playlistRepo, songRepo));

  // Manejo central de errores (express-async-errors captura los async).
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
    }
    if (err?.name === "MulterError" || (err?.status >= 400 && err?.status < 500)) {
      return res.status(err.status ?? 400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "El audio supera los 30 MB" : err.message });
    }
    console.error(err);
    res.status(500).json({ error: "Error interno del servidor" });
  });
  return app;
}
