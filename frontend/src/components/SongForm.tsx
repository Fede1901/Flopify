import { useState } from "react";
import type { Song } from "../types";

interface Props {
  initial?: Song;
  onSave: (d: Partial<Song>, file: File | null) => Promise<void>;
  onCancel: () => void;
}

export default function SongForm({ initial, onSave, onCancel }: Props) {
  const [f, setF] = useState({
    titulo: initial?.titulo ?? "",
    artista: initial?.artista ?? "",
    genero: initial?.genero ?? "",
    duracion: initial?.duracion?.toString() ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  // Al elegir el audio, se lee su duración real y se completa el campo automáticamente.
  const pickFile = (nextFile: File | null) => {
    setFile(nextFile);
    if (!nextFile) return;
    const url = URL.createObjectURL(nextFile);
    const a = new Audio(url);
    a.onloadedmetadata = () => {
      if (isFinite(a.duration)) {
        setF((p) => ({ ...p, duracion: String(Math.round(a.duration)) }));
      }
      URL.revokeObjectURL(url);
    };
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.titulo.trim()) e.titulo = "Escribí el título";
    if (!f.artista.trim()) e.artista = "Escribí el artista";
    if (!f.genero.trim()) e.genero = "Escribí el género";
    if (!(Number(f.duracion) > 0)) e.duracion = "La duración debe ser mayor a 0 segundos";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await onSave({ ...f, duracion: Number(f.duracion) }, file);
    } finally {
      setBusy(false);
    }
  };

  const field = (k: keyof typeof f, label: string, type = "text") => (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={f[k]}
        data-testid={`form-${k}`}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        aria-invalid={!!errors[k]}
      />
      {errors[k] && <small className="err">{errors[k]}</small>}
    </label>
  );

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-form-title"
      onClick={onCancel}
    >
      <div className="dialog song-modal" onClick={(e) => e.stopPropagation()}>
        <form className="panel form" onSubmit={submit} noValidate>
          <h2 id="song-form-title">{initial ? "Editar canción" : "Nueva canción"}</h2>
          {field("titulo", "Título")}
          {field("artista", "Artista")}
          {field("genero", "Género")}
          <label className="field">
            <span>
              Archivo de audio{" "}
              {initial?.audioUrl && !file ? "(ya tiene uno; elegí otro para reemplazarlo)" : ""}
            </span>
            <input
              type="file"
              accept="audio/*"
              data-testid="form-audio"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            {file && <small className="muted">{file.name}</small>}
          </label>
          {field("duracion", "Duración (segundos)", "number")}
          <div className="row end">
            <button type="button" className="btn" onClick={onCancel} disabled={busy}>
              Cancelar
            </button>
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? "Guardando..." : "Guardar canción"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}