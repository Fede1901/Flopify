export interface Song {
  id: string; titulo: string; artista: string; genero: string; duracion: number;
  album?: string; anio?: number; descripcion?: string; audioUrl?: string; activo: boolean;
}
export interface Playlist { id: string; nombre: string; songs: Song[] }
export type Role = "admin" | "user";
export interface User { id: string; email: string; nombre: string; role: Role }
export type SongInput = Pick<Song, "titulo" | "artista" | "genero" | "duracion" | "album" | "anio">;
