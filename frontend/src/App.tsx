import { useCallback, useEffect, useState } from "react";
import { api, getToken, onUnauthorized, setToken } from "./api";
import type { Playlist, Role, Song, User } from "./types";
import SongForm from "./components/SongForm";
import Player from "./components/Player";
import ConfirmDialog from "./components/ConfirmDialog";
import AuthScreen from "./components/AuthScreen";
import PlaylistPickerModal from "./components/ListModal";

interface Pending { title: string; message: string; confirmLabel: string; run: () => void }

function Library({ user, onLogout }: { user: User; onLogout: () => void }) {
  const role: Role = user.role;
  const [view, setView] = useState<"catalog" | "inactive" | "playlists">("catalog");  const [songs, setSongs] = useState<Song[]>([]);
  const [inactive, setInactive] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [artist, setArtist] = useState("");
  const [title, setTitle] = useState("");
  const [current, setCurrent] = useState<Song | null>(null);
  const [playing, setPlaying] = useState(false);
  const [queue, setQueue] = useState<Song[]>([]);
  const [source, setSource] = useState("Catálogo");
  const [editing, setEditing] = useState<Song | "new" | null>(null);
  const [newPl, setNewPl] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; nombre: string } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [playlistModalSong, setPlaylistModalSong] = useState<Song | null>(null);
  
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };
  const guard = async (fn: () => Promise<unknown>, okMsg: string) => {
    try { await fn(); notify(okMsg); } catch (e) { notify((e as Error).message, false); }
  };
  const ask = (p: Pending) => setPending(p);

  const loadSongs = useCallback(
    () => api.songs(artist, title).then(setSongs).catch((e) => notify(e.message, false)),
    [artist, title]
  );
  const loadPlaylists = () => api.playlists().then(setPlaylists).catch(() => {});
  const loadInactive = () => api.inactiveSongs().then(setInactive).catch(() => {});

  // Filtro reactivo con debounce: cada cambio dispara una query al backend.
  useEffect(() => { const t = setTimeout(loadSongs, 250); return () => clearTimeout(t); }, [loadSongs]);
  useEffect(() => { loadPlaylists(); }, []);
  useEffect(() => { if (role === "admin") loadInactive(); else setInactive([]); }, [role]);

  const stopIfCurrent = (id: string) => { if (current?.id === id) { setPlaying(false); setCurrent(null); } };
  const refreshAll = async () => { await Promise.all([loadSongs(), loadPlaylists(), role === "admin" ? loadInactive() : null]); };

  const play = (s: Song, list: Song[] = songs, src = "Catálogo") => {
    setCurrent(s); setQueue(list); setSource(src); setPlaying(true);
  };
  const idx = queue.findIndex((s) => s.id === current?.id);
  const next = () => (queue[idx + 1] ? setCurrent(queue[idx + 1]) : setPlaying(false));
  const prev = () => idx > 0 && setCurrent(queue[idx - 1]);

  const save = async (data: Partial<Song>, file: File | null) => {
    await guard(async () => {
      editing === "new" ? await api.createSong(data, file) : await api.updateSong((editing as Song).id, data, file);
      setEditing(null);
      await refreshAll();
    }, editing === "new" ? "Canción creada" : "Canción actualizada");
  };

  const deactivate = (s: Song) => ask({
    title: "¿Desactivar canción?",
    message: `"${s.titulo}" dejará de verse en el catálogo y en las playlists. Podés reactivarla desde la sección Desactivadas.`,
    confirmLabel: "Desactivar",
    run: () => guard(async () => { await api.deleteSong(s.id); stopIfCurrent(s.id); await refreshAll(); }, "Canción desactivada"),
  });
  const restore = (s: Song) =>
    guard(async () => { await api.restoreSong(s.id); await refreshAll(); }, "Canción reactivada");
  const removeForever = (s: Song) => ask({
    title: "¿Eliminar definitivamente?",
    message: `"${s.titulo}" se borrará de la base de datos, junto con su audio y de todas las playlists. Esta acción no se puede deshacer.`,
    confirmLabel: "Eliminar para siempre",
    run: () => guard(async () => { await api.deleteSongPermanently(s.id); stopIfCurrent(s.id); await refreshAll(); }, "Canción eliminada"),
  });
  const deletePlaylist = (p: Playlist) => ask({
    title: "¿Eliminar playlist?",
    message: `Se eliminará la playlist "${p.nombre}". Las canciones no se borran, solo la lista.`,
    confirmLabel: "Eliminar playlist",
    run: () => guard(async () => { await api.deletePlaylist(p.id); await loadPlaylists(); }, "Playlist eliminada"),
  });

  const songRowActions = (s: Song) => (
    <>
      <button className="btn" data-testid="song-edit" onClick={() => setEditing(s)}>Editar</button>
      <button className="btn danger" data-testid="song-hide" onClick={() => deactivate(s)}>Desactivar</button>
    </>
  );

  function toCapitalize(value?: string): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/\b\p{L}/gu, (char) => char.toUpperCase());
  }

  return (
    <div className="app">
      <header className="top">
    <div className="brand">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 168 168"
        width="48"
        height="48"
        role="img"
        aria-label="Logo de Flopify"
      >
        <circle cx="84" cy="84" r="84" fill="#FA5100" />
        <g transform="rotate(180 84 84)" fill="#FFFFFF">
          <path d="M120.1 116.6c-1.5 2.4-4.6 3.2-7 1.7-19.8-12.1-44.8-14.9-74.2-8.1-2.8.6-5.6-1.1-6.2-3.9-.6-2.8 1.1-5.6 3.9-6.2 32.2-7.4 59.8-4.2 81.8 9.3 2.4 1.5 3.2 4.6 1.7 7.2zm10.2-22.7c-1.9 3-5.8 4-8.8 2.1-22.7-13.9-57.3-18-84.1-9.8-3.4 1-7-0.9-8-4.3-1-3.4.9-7 4.3-8 30.7-9.3 68.8-4.8 94.9 11.2 3 1.9 4 5.8 1.7 8.8zm.9-23.6C104 54.1 59.2 52.6 33.2 60.5c-4.2 1.3-8.6-1.1-9.9-5.3-1.3-4.2 1.1-8.6 5.3-9.9 29.8-9 79.3-7.3 110.7 11.3 3.8 2.2 5 7.1 2.8 10.9-2.2 3.7-7.1 4.9-10.9 2.8z" />
        </g>
      </svg>
      <h1>Flopify</h1>
    </div>
        
        <div className="who">
          <span data-testid="user-name">{toCapitalize(user?.nombre)}{role === "admin" && <small> · administrador</small>}</span>
          <button className="btn small" data-testid="logout" onClick={onLogout}>Cerrar Sesión</button>
        </div>
      </header>

    <aside className="side">
  <nav className="side-nav" aria-label="Menú principal">
    <button
      type="button"
      className={`nav-item ${view === "catalog" || view === "inactive" ? "active" : ""}`}
      onClick={() => setView("catalog")}
    >
      Inicio
    </button>
    <button
      type="button"
      className={`nav-item ${view === "playlists" ? "active" : ""}`}
      onClick={() => setView("playlists")}
    >
      Listas de Reproducción <small>{playlists.length}</small>
    </button>
  </nav>

  
</aside>

     <main className="main">
  {role === "admin" && view !== "playlists" && (
    <div className="tabs" role="tablist">
      <button
        role="tab"
        aria-selected={view === "catalog"}
        className={view === "catalog" ? "on" : ""}
        data-testid="tab-catalog"
        onClick={() => setView("catalog")}
      >
        Catálogo
      </button>
      <button
        role="tab"
        aria-selected={view === "inactive"}
        className={view === "inactive" ? "on" : ""}
        data-testid="tab-inactive"
        onClick={() => {
          setView("inactive");
          loadInactive();
        }}
      >
        Desactivadas <small>{inactive.length}</small>
      </button>
    </div>
  )}

  {view === "catalog" && (
    <>
      <div className="filters">
        <input
          placeholder="Filtrar por artista"
          value={artist}
          data-testid="filter-artist"
          onChange={(e) => setArtist(e.target.value)}
        />
        <input
          placeholder="Filtrar por título"
          value={title}
          data-testid="filter-title"
          onChange={(e) => setTitle(e.target.value)}
        />
        {role === "admin" && (
          <button
            className="btn primary"
            data-testid="new-song"
            onClick={() => setEditing("new")}
          >
            Nueva canción
          </button>
        )}
      </div>

      {editing && (
        <SongForm
          initial={editing === "new" ? undefined : editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      {songs.length === 0 ? (
        <p className="muted">No hay canciones con esos filtros.</p>
      ) : (
        <ul className="songs">
          {songs.map((s) => (
            <li
              key={s.id}
              data-testid="song-row"
              className={current?.id === s.id ? "on" : ""}
            >
              <button
                className="btn round"
                data-testid="song-play"
                aria-label={`Reproducir ${s.titulo}`}
                onClick={() => play(s)}
              >
                ▶
              </button>
              <div className="info">
                <strong>{s.titulo}</strong>
                <span>
                  {s.artista} · {s.genero}
                </span>
              </div>
             <button
                type="button"
                className="btn add-pl-btn"
                onClick={() => setPlaylistModalSong(s)}
                aria-label={`Agregar ${s.titulo} a una playlist`}
                title="Agregar a playlists"
                data-testid="add-to-playlist-btn"
>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
              {role === "admin" && songRowActions(s)}
            </li>
          ))}
        </ul>
      )}
    </>
  )}

  {view === "inactive" && role === "admin" && (
    <section>
      <h2>Canciones desactivadas</h2>
      {inactive.length === 0 ? (
        <p className="muted">
          No hay canciones desactivadas. Las que desactives desde el catálogo
          aparecerán acá.
        </p>
      ) : (
        <ul className="songs">
          {inactive.map((s) => (
            <li key={s.id} data-testid="inactive-row">
              <div className="info">
                <strong>{s.titulo}</strong>
                <span>
                  {s.artista} · {s.genero}
                </span>
              </div>
              <button
                className="btn primary"
                data-testid="song-restore"
                onClick={() => restore(s)}
              >
                Reactivar
              </button>
              <button
                className="btn danger"
                data-testid="song-delete-forever"
                onClick={() => removeForever(s)}
              >
                Eliminar definitivamente
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )}

  {view === "playlists" && (
    <section className="playlists-view">
      <div className="side-section">
        <h2>Crear Lista de Reproducción</h2>
        <form
        className="row"
        onSubmit={(e) => {
        e.preventDefault();
        guard(
          async () => {
            await api.createPlaylist(newPl);
            setNewPl("");
            await loadPlaylists();
            setView("playlists");
          },
          "Lista de Reproducción Creada"
          );
        }}
      >
      <input
        placeholder="Nombre de la Lista de Reproducción"
        value={newPl}
        data-testid="playlist-name"
        onChange={(e) => setNewPl(e.target.value)}
      />
      <button className="btn primary" data-testid="playlist-create">
        Crear
      </button>
      </form>
    </div>
      <h2>Listas de Reproducción</h2>
      {playlists.length === 0 && (
        <p className="muted">Todavía no tenés playlists. Creá la primera.</p>
      )}
      {playlists.map((p) => {
  const isRenaming = renaming?.id === p.id;

  return (
    <section key={p.id} className="pl" data-testid="playlist">
      {isRenaming ? (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            guard(async () => {
              await api.renamePlaylist(p.id, renaming.nombre);
              setRenaming(null);
              await loadPlaylists();
            }, "Playlist renombrada");
          }}
        >
          <input
            value={renaming.nombre}
            autoFocus
            data-testid="playlist-rename-input"
            aria-label="Nuevo nombre"
            onChange={(e) =>
              setRenaming({ id: p.id, nombre: e.target.value })
            }
          />
          <button
            className="btn primary small"
            data-testid="playlist-rename-save"
          >
            Guardar
          </button>
          <button
            type="button"
            className="btn small"
            onClick={() => setRenaming(null)}
          >
            Cancelar
          </button>
        </form>
      ) : (
        <h3>
          {p.nombre} <small>{p.songs.length}</small>
        </h3>
      )}

      <div className="row wrap">

        {!isRenaming && (
          <>
          <button
          className="btn primary small"
          data-testid="playlist-play"
          disabled={p.songs.length === 0}
          onClick={() => play(p.songs[0], p.songs, p.nombre)}
        >
          ▶ Reproducir
        </button>
            <button
              className="btn small"
              data-testid="playlist-rename"
              onClick={() => setRenaming({ id: p.id, nombre: p.nombre })}
            >
              Renombrar
            </button>
            <button
              className="btn small danger"
              data-testid="playlist-delete"
              onClick={() => deletePlaylist(p)}
            >
              Eliminar
            </button>
          </>
        )}
      </div>

      <ul>
        {p.songs.map((s) => (
          <li key={s.id} data-testid="playlist-song">
            <button
              className="link"
              onClick={() => play(s, p.songs, p.nombre)}
            >
              {s.titulo}
            </button>
            <button
              className="x"
              aria-label={`Quitar ${s.titulo}`}
              onClick={() =>
                guard(async () => {
                  await api.removeFromPlaylist(p.id, s.id);
                  await loadPlaylists();
                }, "Canción quitada")
              }
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      
    </section>
  );
})}
    </section>
  )}
</main>

      <Player song={current} playing={playing} source={source}
        hasNext={idx >= 0 && idx < queue.length - 1} hasPrev={idx > 0}
        onToggle={() => setPlaying(!playing)} onNext={next} onPrev={prev} />
      {toast && <div className={`toast ${toast.ok ? "ok" : "bad"}`} role="status">{toast.msg}</div>}
      {pending && (
        <ConfirmDialog title={pending.title} message={pending.message} confirmLabel={pending.confirmLabel}
          onCancel={() => setPending(null)} onConfirm={() => { const run = pending.run; setPending(null); run(); }} />
      )}
      
        {playlistModalSong && (
      <PlaylistPickerModal
      song={playlistModalSong}
      playlists={playlists}
      onClose={() => setPlaylistModalSong(null)}
       onSave={async (selectedIds) => {
        const song = playlistModalSong;
        await guard(async () => {
          // playlists que ya tenían la canción
          const before = playlists
            .filter((p) => p.songs.some((s) => s.id === song.id))
            .map((p) => p.id);
          const toAdd = selectedIds.filter((id) => !before.includes(id));
          const toRemove = before.filter((id) => !selectedIds.includes(id));
          await Promise.all([
            ...toAdd.map((id) => api.addToPlaylist(id, song.id)),
            ...toRemove.map((id) => api.removeFromPlaylist(id, song.id)),
          ]);
          await loadPlaylists();
        }, "Playlists actualizadas");
        setPlaylistModalSong(null);
      }}
  />
)}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(!!getToken());
  const [notice, setNotice] = useState("");

  useEffect(() => {
    onUnauthorized(() => { setToken(null); setUser(null); setNotice("Tu sesión expiró. Iniciá sesión de nuevo."); });
    if (getToken()) api.me().then(setUser).catch(() => setToken(null)).finally(() => setChecking(false));
  }, []);

  if (checking) return <p className="muted center">Cargando…</p>;
  if (!user) return <AuthScreen notice={notice} onAuth={(u) => { setNotice(""); setUser(u); }} />;
  // key: al cambiar de usuario se reinicia todo el estado (playlists, reproductor, filtros)
  return <Library key={user.id} user={user} onLogout={() => { setToken(null); setUser(null); }} />;
}

