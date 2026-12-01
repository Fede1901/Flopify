import { Request, Router } from "express";
import { MongoRepository } from "typeorm";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { Playlist } from "../../entities/Playlist";
import { Song } from "../../entities/Song";
import { toObjectId } from "../../utils/objectId";

const nameSchema = z.object({ nombre: z.string().trim().min(1, "El nombre es obligatorio").max(60) });

// Todas las operaciones están limitadas a las playlists del usuario autenticado.
export function playlistRoutes(playlists: MongoRepository<Playlist>, songs: MongoRepository<Song>) {
  const router = Router();
  const uid = (req: Request) => (req as any).user.id as string;

  const withSongs = async (p: Playlist) => {
    const ids = p.songIds.map((id) => new ObjectId(id));
    const found = ids.length ? await songs.find({ where: { _id: { $in: ids }, activo: true } as any }) : [];
    return { id: p.id, nombre: p.nombre, songs: found };
  };

  // Busca la playlist solo si pertenece al usuario: si no, es como si no existiera.
  const mine = (req: Request) =>
    playlists.findOneBy({ _id: toObjectId(req.params.id), userId: uid(req) } as any);
  const notFound = { error: "Playlist no encontrada" };

  router.get("/", async (req, res) => {
    const list = await playlists.find({ where: { userId: uid(req) } });
    res.json(await Promise.all(list.map(withSongs)));
  });

  router.post("/", async (req, res) => {
    const { nombre } = nameSchema.parse(req.body);
    const saved = await playlists.save({ nombre, songIds: [], userId: uid(req) });
    res.status(201).json(await withSongs(saved));
  });

  router.put("/:id", async (req, res) => {
    const { nombre } = nameSchema.parse(req.body);
    const p = await mine(req);
    if (!p) return res.status(404).json(notFound);
    p.nombre = nombre;
    res.json(await withSongs(await playlists.save(p)));
  });

  router.post("/:id/songs", async (req, res) => {
    const { songId } = z.object({ songId: z.string().length(24) }).parse(req.body);
    const p = await mine(req);
    if (!p) return res.status(404).json(notFound);
    if (!p.songIds.includes(songId)) p.songIds.push(songId);
    res.json(await withSongs(await playlists.save(p)));
  });

  router.delete("/:id/songs/:songId", async (req, res) => {
    const p = await mine(req);
    if (!p) return res.status(404).json(notFound);
    p.songIds = p.songIds.filter((s) => s !== req.params.songId);
    res.json(await withSongs(await playlists.save(p)));
  });

  router.delete("/:id", async (req, res) => {
    const p = await mine(req);
    if (!p) return res.status(404).json(notFound);
    await playlists.deleteOne({ _id: p.id });
    res.status(204).end();
  });

  return router;
}
