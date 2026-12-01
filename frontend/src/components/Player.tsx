import { useEffect, useMemo, useRef, useState } from "react";
import { audioSrc } from "../api";
import type { Song } from "../types";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

interface Props {
  song: Song | null; playing: boolean; source: string;
  hasNext: boolean; hasPrev: boolean;
  onToggle: () => void; onNext: () => void; onPrev: () => void;
}

// Con archivo subido suena audio real; sin archivo, simula el avance con un temporizador.
export default function Player({ song, playing, source, hasNext, hasPrev, onToggle, onNext, onPrev }: Props) {
  const audio = useMemo(() => new Audio(), []);
  const src = song ? audioSrc(song) : null;
  const [elapsed, setElapsed] = useState(0);
  const [dur, setDur] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const nextRef = useRef(onNext);
  const [prevVolume, setPrevVolume] = useState(volume > 0 ? volume : 0.7);
  const toggleMute = () => {
    if (volume === 0) {
      setVolume(prevVolume > 0 ? prevVolume : 0.7);
    } else {
      setPrevVolume(volume);
      setVolume(0);
    }
  };
  nextRef.current = onNext;

  // Cambio de canción
  useEffect(() => {
    setElapsed(0);
    setDur(song?.duracion ?? 0);
    if (src) { audio.src = src; } else { audio.pause(); audio.removeAttribute("src"); }
  }, [song?.id, src]);

  // Play / pausa
  useEffect(() => {
    if (!src) return;
    playing ? audio.play().catch(() => {}) : audio.pause();
  }, [playing, song?.id, src]);

  useEffect(() => { audio.volume = volume; }, [volume]);

  // Eventos del <audio>
  useEffect(() => {
    const time = () => setElapsed(audio.currentTime);
    const meta = () => isFinite(audio.duration) && setDur(audio.duration);
    const end = () => nextRef.current();
    audio.addEventListener("timeupdate", time);
    audio.addEventListener("loadedmetadata", meta);
    audio.addEventListener("ended", end);
    return () => {
      audio.removeEventListener("timeupdate", time);
      audio.removeEventListener("loadedmetadata", meta);
      audio.removeEventListener("ended", end);
      audio.pause();
    };
  }, [audio]);

  // Modo simulado
  useEffect(() => {
    if (src || !song || !playing) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [src, song?.id, playing]);
  useEffect(() => { if (!src && song && elapsed >= song.duracion) nextRef.current(); }, [elapsed]);

  const seek = (v: number) => { setElapsed(v); if (src) audio.currentTime = v; };

  if (!song) return <footer className="player idle">Elegí una canción para empezar a escuchar</footer>;

  return (
    <footer className="player" data-testid="player">
      <div className="now">
        <strong data-testid="player-title">{song.titulo}</strong>
        <span>{song.artista} · {source}</span>
        <span data-testid="player-state" className="state">
          {playing ? "Reproduciendo" : "En pausa"}{src ? "" : " (simulado)"}
        </span>
      </div>
      <div className="transport">
        <div className="controls">
          <button className="btn skip" onClick={onPrev} disabled={!hasPrev} data-testid="player-prev" aria-label="Canción anterior">⏮</button>
          <button className="btn round" onClick={onToggle} data-testid="player-toggle" aria-label={playing ? "Pausar" : "Reproducir"}>
            {playing ? "❚❚" : "▶"}
          </button>
          <button className="btn skip" onClick={onNext} disabled={!hasNext} data-testid="player-next" aria-label="Siguiente canción">⏭</button>
        </div>
        <div className="seek">
          <time>{fmt(elapsed)}</time>
          <input type="range" min={0} max={Math.max(dur, 1)} step={1} value={Math.min(elapsed, dur)}
            onChange={(e) => seek(Number(e.target.value))} data-testid="player-seek" aria-label="Posición de la canción" />
          <time>{fmt(dur)}</time>
        </div>
      </div>
     <div className="vol vol-min">
  <button
    type="button"
    className="vol-icon"
    onClick={toggleMute}
    aria-label={volume === 0 ? "Activar sonido" : "Silenciar"}
    aria-pressed={volume === 0}
  >
    {volume === 0 ? (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </svg>
    ) : (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        {volume > 0.45 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      </svg>
    )}
  </button>
  <input
    type="range"
    min={0}
    max={1}
    step={0.05}
    value={volume}
    style={{ "--vol-pct": `${volume * 100}%` } as React.CSSProperties}
    onChange={(e) => {
      const next = Number(e.target.value);
      if (next > 0) setPrevVolume(next);
      setVolume(next);
    }}
    data-testid="player-volume"
    aria-label="Volumen"
  />
</div>
    </footer>
  );
}
