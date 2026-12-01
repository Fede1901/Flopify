import { Request, Router } from "express";
import { MongoRepository } from "typeorm";
import fs from "fs";
import path from "path";
import { Song } from "../../entities/Song";
import { Playlist } from "../../entities/Playlist";
import { requireAdmin } from "../../middleware/auth";
import { upload, UPLOADS_DIR } from "../../middleware/upload";
import { SongService } from "./song.service";
import { songSchema, songUpdateSchema } from "./song.validation";
import { toObjectId } from "../../utils/objectId";

export function songRoutes(repo: MongoRepository<Song>, playlists: MongoRepository<Playlist>) {
  const router = Router();
  const service = new SongService(repo as any);
  const notFound = { error: "Canción no encontrada" };

  // GET /songs?artist=&title=   (admin: ?inactive=true lista las desactivadas)
  router.get("/", async (req, res) => {
    const { artist, title, all, inactive } = req.query as Record<string, string>;
    const isAdmin = (req as any).user.role === "admin";
    res.json(await service.list({
      artist, title,
      includeInactive: all === "true" && isAdmin,
      onlyInactive: inactive === "true" && isAdmin,
    }));
  });

  // multipart/form-data: campos de texto + archivo opcional en el campo "audio"
  const audioField = (req: Request) => (req.file ? { audioUrl: `/uploads/${req.file.filename}` } : {});

  router.post("/", requireAdmin, upload.single("audio"), async (req, res) => {
    res.status(201).json(await service.create({ ...songSchema.parse(req.body), ...audioField(req) }));
  });

   router.put("/:id", requireAdmin, upload.single("audio"), async (req, res) => {
    const discardUpload = () => { if (req.file) fs.unlink(req.file.path, () => {}); };
    try {
      const data = songUpdateSchema.parse(req.body);
      // si se sube un audio nuevo, se recuerda el anterior para borrarlo
      const previous = req.file
        ? await repo.findOneBy({ _id: toObjectId(req.params.id) } as any)
        : null;
      const song = await service.update(req.params.id, { ...data, ...audioField(req) });
      if (!song) {
        discardUpload();                       // la canción no existe: no dejar el archivo
        return res.status(404).json(notFound);
      }
      if (previous?.audioUrl) {
        fs.unlink(path.join(UPLOADS_DIR, path.basename(previous.audioUrl)), () => {});
      }
      res.json(song);
    } catch (e) {
      discardUpload();                         // validación fallida: no dejar archivos huérfanos
      throw e;
    }
  });

  // Baja lógica
  router.delete("/:id", requireAdmin, async (req, res) => {
    const song = await service.softDelete(req.params.id);
    song ? res.json(song) : res.status(404).json(notFound);
  });

  // Reactivar
  router.post("/:id/restore", requireAdmin, async (req, res) => {
    const song = await service.restore(req.params.id);
    song ? res.json(song) : res.status(404).json(notFound);
  });

  // Eliminación definitiva (solo canciones ya desactivadas): borra el documento,
  // el archivo de audio y la referencia en todas las playlists.
  router.delete("/:id/permanent", requireAdmin, async (req, res) => {
    const song = await service.hardDelete(req.params.id);
    if (!song) return res.status(404).json(notFound);
    const id = song.id.toString();
    await playlists.updateMany({ songIds: id }, { $pull: { songIds: id } } as any);
    if (song.audioUrl) fs.unlink(path.join(UPLOADS_DIR, path.basename(song.audioUrl)), () => {});
    res.status(204).end();
  });

  return router;
}
