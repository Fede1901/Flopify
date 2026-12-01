import type { Playlist, Song, User } from "./types";

const KEY = "flopify_token";
export const getToken = (): string | null => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* storage no disponible */ }
};

// Se invoca cuando el backend responde 401 con una sesión activa (token vencido o inválido)
let onUnauthorizedCb: () => void = () => {};
export const onUnauthorized = (cb: () => void) => (onUnauthorizedCb = cb);

// URL pública del audio subido (pasa por el proxy de Vite)
export const audioSrc = (s: Song) => (s.audioUrl ? `/api${s.audioUrl}` : null);

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    // Con FormData el navegador define solo el Content-Type (multipart + boundary)
    headers: {
      ...(typeof init.body === "string" && { "Content-Type": "application/json" }),
      ...(getToken() && { Authorization: `Bearer ${getToken()}` }),
    },
  });
  if (res.status === 401 && getToken()) onUnauthorizedCb();
  if (res.status === 204) return undefined as T;
  const body = await res.json();
  if (!res.ok) {
    const details = body.details ? Object.values(body.details).flat().join(". ") : "";
    throw new Error(details || body.error || "Error inesperado");
  }
  return body as T;
}

const json = (data: unknown) => JSON.stringify(data);

function songForm(data: Partial<Song>, file?: File | null) {
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => v !== undefined && fd.append(k, String(v)));
  if (file) fd.append("audio", file);
  return fd;
}

async function startSession(path: string, data: unknown) {
  const r = await http<{ token: string; user: User }>(path, { method: "POST", body: json(data) });
  setToken(r.token);
  return r.user;
}

export const api = {
  login: (email: string, password: string) => startSession("/auth/login", { email, password }),
  register: (nombre: string, email: string, password: string) => startSession("/auth/register", { nombre, email, password }),
  me: () => http<User>("/auth/me"),
  songs: (artist: string, title: string, all = false) =>
    http<Song[]>(`/songs?${new URLSearchParams({ artist, title, ...(all && { all: "true" }) })}`),
  createSong: (d: Partial<Song>, file?: File | null) => http<Song>("/songs", { method: "POST", body: songForm(d, file) }),
  updateSong: (id: string, d: Partial<Song>, file?: File | null) =>
    http<Song>(`/songs/${id}`, { method: "PUT", body: songForm(d, file) }),
  deleteSong: (id: string) => http<Song>(`/songs/${id}`, { method: "DELETE" }),
  inactiveSongs: () => http<Song[]>("/songs?inactive=true"),
  restoreSong: (id: string) => http<Song>(`/songs/${id}/restore`, { method: "POST" }),
  deleteSongPermanently: (id: string) => http<void>(`/songs/${id}/permanent`, { method: "DELETE" }),
  playlists: () => http<Playlist[]>("/playlists"),
  createPlaylist: (nombre: string) => http<Playlist>("/playlists", { method: "POST", body: json({ nombre }) }),
  renamePlaylist: (id: string, nombre: string) => http<Playlist>(`/playlists/${id}`, { method: "PUT", body: json({ nombre }) }),
  deletePlaylist: (id: string) => http<void>(`/playlists/${id}`, { method: "DELETE" }),
  addToPlaylist: (pid: string, songId: string) =>
    http<Playlist>(`/playlists/${pid}/songs`, { method: "POST", body: json({ songId }) }),
  removeFromPlaylist: (pid: string, songId: string) =>
    http<Playlist>(`/playlists/${pid}/songs/${songId}`, { method: "DELETE" }),
};
