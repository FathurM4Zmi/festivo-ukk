"use client";

import { useEffect, useState } from "react";
import { fetchRadio, type PublicRadioTrack } from "@/lib/landing-api";

export default function RadioSection() {
  const [tracks, setTracks] = useState<PublicRadioTrack[]>([]);
  const [index, setIndex] = useState(0);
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

  return (
    <section
      id="radio"
      className="relative overflow-hidden bg-panel py-20 text-mist sm:py-28"
      aria-label="Festivo Radio"
    >
      <div className="pointer-events-none absolute -right-24 top-0 size-[420px] rounded-full bg-violet/30 blur-[140px]" />
      <div className="pointer-events-none absolute -left-24 bottom-0 size-[340px] rounded-full bg-magenta/20 blur-[140px]" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-mist/[0.04] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-lime">
              <span className="font-bold">04</span>
              <span className="size-1 rounded-full bg-lime" />
              Festivo Radio
            </span>
            <h2 className="mt-5 font-display text-[clamp(2rem,5.4vw,4.2rem)] font-black uppercase leading-[0.95] tracking-[-0.03em]">
              Putar lagu
              <br />
              <span className="bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent">
                sebelum berangkat.
              </span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-mist-soft sm:text-base">
              Playlist Spotify yang dikurasi admin Festivo. Pilih lagu untuk
              memutar cuplikannya langsung di halaman ini.
            </p>
            <p className="label-mono mt-4 text-mist-muted">
              Sumber: GET /api/radio
            </p>

            {tracks.length > 0 && (
              <div className="mt-8 border-t border-line pt-4">
                <p className="label-mono mb-3 text-mist-muted">
                  Playlist ({tracks.length} lagu)
                </p>
                <ul className="flex flex-col gap-1.5">
                  {tracks.map((track, trackIndex) => {
                    const active = trackIndex === index;
                    return (
                      <li key={track.id}>
                        <button
                          type="button"
                          onClick={() => setIndex(trackIndex)}
                          aria-pressed={active}
                          className={`flex w-full items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left transition-all ${
                            active
                              ? "border-lime/60 bg-lime/10 text-mist"
                              : "border-transparent text-mist-soft hover:border-line hover:bg-mist/[0.04] hover:text-mist"
                          }`}
                        >
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              active ? "text-lime" : "text-mist-muted"
                            }`}
                          >
                            {String(trackIndex + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-base font-bold leading-tight">
                              {track.title}
                            </span>
                            <span className="block truncate text-xs text-mist-muted">
                              {track.artist}
                            </span>
                          </span>
                          {active && (
                            <span className="flex items-end gap-[3px]" aria-hidden>
                              {[0, 1, 2].map((i) => (
                                <span
                                  key={i}
                                  className="music-bar block w-[3px] rounded-full bg-lime"
                                  data-paused="false"
                                  style={{
                                    height: 14,
                                    animationDelay: `${i * 0.16}s`,
                                  }}
                                />
                              ))}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[1.75rem] bg-gradient-to-br from-violet via-magenta to-lime p-[1.5px] shadow-hard">
              <div className="rounded-[calc(1.75rem-1.5px)] bg-void/95 p-3 sm:p-4">
                <div className="flex items-center justify-between px-2 pb-3 pt-1">
                  <span className="label-mono flex items-center gap-2 text-mist-soft">
                    <span className="inline-block size-2 animate-pulse rounded-full bg-lime" />
                    Now playing
                  </span>
                  <span className="label-mono text-mist-muted">
                    {loading
                      ? "Memuat…"
                      : current
                        ? `${index + 1} / ${tracks.length}`
                        : "Offline"}
                  </span>
                </div>

                <div className="rounded-[1.35rem] bg-panel px-4 pb-4 pt-5 sm:px-6">
                  {loading ? (
                    <div className="flex h-[300px] items-center justify-center">
                      <p className="label-mono animate-pulse text-mist-muted">
                        Memuat playlist…
                      </p>
                    </div>
                  ) : current?.embed_url ? (
                    <>
                      <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-mist sm:text-3xl">
                        {current.title}
                      </h3>
                      <p className="mt-2 text-sm text-mist-soft">
                        {current.artist}
                      </p>
                      <iframe
                        key={current.embed_url}
                        src={current.embed_url}
                        title={`Festivo Radio — ${current.title}`}
                        width="100%"
                        height="352"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        className="mt-5 rounded-2xl border border-line"
                      />
                      <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-mist-muted">
                        Diputar lewat Spotify
                      </p>
                    </>
                  ) : (
                    <div className="flex h-[300px] flex-col items-center justify-center text-center">
                      <p className="font-display text-xl font-bold text-mist">
                        Belum ada playlist aktif
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-mist-soft">
                        Admin dapat menambahkan lagu Spotify melalui menu Festivo
                        Radio di panel admin.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
