import { toObjectId } from "../../utils/objectId";
import { Song } from "../../entities/Song";

export interface SongFilters {
  artist?: string;
  title?: string;
  includeInactive?: boolean;
  onlyInactive?: boolean;
}

// Interfaz mínima del repositorio: permite mockearlo en los tests.
export interface SongRepo {
  find(options: any): Promise<Song[]>;
  findOneBy(where: any): Promise<Song | null>;
  save(song: Partial<Song>): Promise<Song>;
  deleteOne(where: any): Promise<unknown>;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Función pura: traduce filtros a una query de Mongo (una sola consulta, sin filtrar en memoria).
export function buildSongQuery(f: SongFilters) {
  const query: Record<string, any> = {};
  if (f.onlyInactive) query.activo = false;
  else if (!f.includeInactive) query.activo = true;
  if (f.artist?.trim()) query.artista = { $regex: escapeRegex(f.artist.trim()), $options: "i" };
  if (f.title?.trim()) query.titulo = { $regex: escapeRegex(f.title.trim()), $options: "i" };
  return query;
}

export class SongService {
  constructor(private repo: SongRepo) {}

  list(filters: SongFilters = {}) {
    return this.repo.find({ where: buildSongQuery(filters), order: { titulo: "ASC" } });
  }

  create(data: Partial<Song>) {
    return this.repo.save({ ...data, activo: true });
  }

  async update(id: string, data: Partial<Song>) {
    const song = await this.repo.findOneBy({ _id: toObjectId(id) });
    if (!song) return null;
    return this.repo.save({ ...song, ...data });
  }

  // Baja lógica: no borra el documento, solo marca activo = false.
  async softDelete(id: string) {
    const song = await this.repo.findOneBy({ _id: toObjectId(id) });
    if (!song) return null;
    return this.repo.save({ ...song, activo: false });
  }

  // Reactivar una canción desactivada
  async restore(id: string) {
    const song = await this.repo.findOneBy({ _id: toObjectId(id) });
    if (!song) return null;
    return this.repo.save({ ...song, activo: true });
  }

  // Eliminación definitiva: solo permitida si la canción ya está desactivada.
  async hardDelete(id: string) {
    const song = await this.repo.findOneBy({ _id: toObjectId(id) });
    if (!song) return null;
    if (song.activo) {
      const err: any = new Error("Primero hay que desactivar la canción");
      err.status = 409;
      throw err;
    }
    await this.repo.deleteOne({ _id: song.id });
    return song;
  }
}
