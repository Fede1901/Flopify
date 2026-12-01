import { Song, Playlist } from "../types";
import { useMemo, useState } from "react";

export default function PlaylistPickerModal({
  song,
  playlists,
  onClose,
  onSave,
}: {
  song: Song;
  playlists: Playlist[];
  onClose: () => void;
  onSave: (selectedIds: string[]) => Promise<void>;
}) {
  const initialSelected = useMemo(() => {
    return playlists
      .filter((p) => {
        const list = (p as Playlist & { canciones?: { id: string }[]; songIds?: string[] });
        if (Array.isArray(list.songIds)) return list.songIds.includes(song.id);
        if (Array.isArray(list.canciones)) return list.canciones.some((c) => c.id === song.id);
        return false;
      })
      .map((p) => p.id);
  }, [playlists, song.id]);

  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [saving, setSaving] = useState(false);

  const togglePlaylist = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave(selected);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pl-modal-title" onClick={onClose}>
      <div className="dialog pl-modal" onClick={(e) => e.stopPropagation()}>
        <h2 id="pl-modal-title">Agregar a playlists</h2>
        <p className="muted">
          <strong>{song.titulo}</strong> — {song.artista}
        </p>

        {playlists.length === 0 ? (
          <p className="muted">Todavía no tenés playlists creadas.</p>
        ) : (
          <ul className="pl-check-list">
            {playlists.map((p) => {
              const checked = selected.includes(p.id);
              return (
                <li key={p.id}>
                  <label className="pl-check-row">
                    <span className="pl-check-name">{p.nombre}</span>
                    <input
                      type="checkbox"
                      className="pl-check-input"
                      checked={checked}
                      onChange={() => togglePlaylist(p.id)}
                    />
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        <div className="row end">
          <button type="button" className="btn" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={handleConfirm}
            disabled={saving || playlists.length === 0}
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
