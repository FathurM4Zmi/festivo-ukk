"use client";

import { useEffect, useState } from "react";
import { fetchRadio, type PublicRadioTrack } from "@/lib/landing-api";

export default function MusicPlayer() {
  const [tracks, setTracks] = useState<PublicRadioTrack[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchRadio()
      .then((list) => {
        if (active) setTracks(list);
      })
      .catch(() => {
        if (active) setTracks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const current = tracks[index] ?? null;

  const step = (direction: 1 | -1) => {
    if (!tracks.length) return;
    setIndex((value) => (value + direction + tracks.length) % tracks.length);
  };

  return (
    <div className="fixed bottom-4 left-4 z-30 w-[calc(100%-2rem)] max-w-sm sm:bottom-6 sm:left-6 sm:w-auto">
      <div className="glass-strong overflow-hidden rounded-3xl shadow-hard-sm">
        <div className="flex items-center gap-3 p-2 pr-3">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Tutup Festivo Radio" : "Putar Festivo Radio"}
            aria-expanded={open}
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lime to-cyan text-void transition-transform hover:scale-105 active:scale-95"
          >
            {open ? (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor">
                <path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.2-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2Z" />
              </svg>
            )}
          </button>

          <div className="flex items-end gap-[3px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="music-bar block w-[3px] rounded-full bg-lime"
                data-paused={open ? "false" : "true"}
                style={{ height: 18, animationDelay: `${i * 0.16}s` }}
              />
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-lime">
              Festivo Radio
            </p>
            <p className="truncate text-[11px] text-mist-soft">
              {loading
                ? "Memuat playlist…"
                : current
                  ? `${current.title} · ${current.artist}`
                  : "Belum ada playlist"}
            </p>
          </div>

          {tracks.length > 1 && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Playlist sebelumnya"
                className="grid size-8 place-items-center rounded-full text-mist-soft transition-colors hover:bg-mist/10 hover:text-mist"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Playlist berikutnya"
                className="grid size-8 place-items-center rounded-full text-mist-soft transition-colors hover:bg-mist/10 hover:text-mist"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {open && current?.embed_url && (
          <div className="border-t border-line p-2">
            <iframe
              key={current.embed_url}
              src={current.embed_url}
              title={`Festivo Radio — ${current.title}`}
              width="100%"
              height="152"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              className="rounded-xl border border-line"
            />
            <p className="px-1 pt-1.5 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-mist-muted">
              Diputar lewat Spotify
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
