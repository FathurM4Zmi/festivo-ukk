"use client";

import { motion } from "framer-motion";
import { formatDate, formatIDR } from "@/lib/data";
import { useConcerts } from "@/lib/concert-context";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Hero() {
  const { concerts, concert, selectConcert, loading, error } = useConcerts();

  const cities = Array.from(new Set(concerts.map((item) => item.city)));
  const totalRemaining = concerts.reduce(
    (sum, item) => sum + Math.max(0, item.remaining),
    0,
  );
  const totalSold = concerts.reduce(
    (sum, item) => sum + Math.max(0, item.percentSold),
    0,
  );
  const avgSold = concerts.length ? Math.round(totalSold / concerts.length) : 0;

  const featured = concert ?? concerts[0] ?? null;
  const artistLine =
    concerts
      .slice(0, 4)
      .map((item) => item.artist)
      .filter(Boolean)
      .join(" · ") || "Line-up terbaru langsung dari database Festivo";

  const stats = [
    {
      label: "Konser",
      value: loading ? "—" : String(concerts.length).padStart(2, "0"),
      tone: "text-mist",
    },
    {
      label: "Kota",
      value: loading ? "—" : String(cities.length).padStart(2, "0"),
      tone: "text-mist",
    },
    {
      label: "Rata-rata terjual",
      value: loading ? "—" : `${avgSold}%`,
      tone: "text-lime",
    },
  ];

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-28 sm:pt-32"
      aria-label="Hero"
    >
      {/* Aurora background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 hero-aurora" />
        <div className="absolute inset-0 grid-lines" />
        <div className="absolute -left-32 top-10 size-[420px] animate-float-slow rounded-full bg-violet/40 blur-[130px]" />
        <div className="absolute -right-24 top-40 size-[380px] animate-pulse-ring rounded-full bg-magenta/30 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 size-[320px] rounded-full bg-cyan/20 blur-[130px]" />
        <div className="absolute inset-0 paper-grain" />
      </div>

      <div className="relative mx-auto max-w-[1280px] px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left copy */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-mist/[0.05] px-4 py-2 backdrop-blur"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-lime" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-soft sm:text-[11px]">
                Edisi Konser 2026 · Tiket terbatas
              </span>
            </motion.div>

            <h1 className="mt-7 font-display text-[clamp(2.7rem,8.2vw,6.6rem)] font-black uppercase leading-[0.92] tracking-[-0.04em] text-mist">
              {["Panggung", "yang", "menanti."].map((word, index) => (
                <span key={word} className="block overflow-hidden pb-[0.06em]">
                  <motion.span
                    initial={{ y: "115%" }}
                    animate={{ y: "0%" }}
                    transition={{
                      duration: 0.9,
                      ease: EASE,
                      delay: 0.06 + index * 0.1,
                    }}
                    className={`block ${
                      index === 2
                        ? "bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent"
                        : ""
                    }`}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.42 }}
              className="mt-7 max-w-xl text-base leading-relaxed text-mist-soft sm:text-lg"
            >
              {artistLine}. Semua jadwal, line-up, kelas tiket, dan suasana
              venue dirangkum rapi — datanya langsung dari panggung Festivo.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.52 }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <a
                href="#konser"
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-lime to-cyan px-7 py-4 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-void transition-all hover:shadow-[0_0_36px_-6px_rgba(215,255,79,0.8)]"
              >
                Jelajahi Konser
                <svg
                  viewBox="0 0 24 24"
                  className="size-4 transition-transform group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a
                href="#tiket"
                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-mist/[0.04] px-7 py-4 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-mist backdrop-blur transition-colors hover:border-lime/60 hover:text-lime"
              >
                Lihat Kategori Tiket
              </a>
            </motion.div>

            {/* Stats boxes */}
            <motion.dl
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.65 }}
              className="mt-12 grid grid-cols-3 gap-2.5 sm:gap-4"
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="glass-panel rounded-2xl px-3.5 py-4 sm:rounded-3xl sm:px-5 sm:py-5"
                >
                  <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-muted sm:text-[10px]">
                    {stat.label}
                  </dt>
                  <dd
                    className={`mt-1.5 font-display text-2xl font-extrabold leading-none sm:text-4xl ${stat.tone}`}
                  >
                    {stat.value}
                  </dd>
                </div>
              ))}
            </motion.dl>
          </div>

          {/* Right featured poster */}
          <motion.div
            initial={{ opacity: 0, y: 30, rotate: 1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.85, ease: EASE, delay: 0.2 }}
            className="lg:col-span-5"
          >
            {error ? (
              <div className="glass-panel rounded-3xl p-7">
                <p className="label-mono text-magenta">Koneksi terputus</p>
                <p className="mt-3 font-display text-xl font-bold leading-snug text-mist">
                  {error}
                </p>
                <p className="mt-3 text-sm text-mist-soft">
                  Pastikan backend Festivo berjalan di{" "}
                  <span className="font-mono text-lime">
                    http://localhost:4000
                  </span>
                  .
                </p>
              </div>
            ) : loading || !featured ? (
              <div className="flex aspect-[4/5] items-center justify-center rounded-[2rem] border border-line bg-panel">
                <p className="label-mono animate-pulse text-mist-muted">
                  Memuat konser…
                </p>
              </div>
            ) : (
              <>
                <div className="group relative rounded-[2rem] bg-gradient-to-br from-violet via-magenta/70 to-lime p-[1.5px] shadow-hard">
                  <div className="relative overflow-hidden rounded-[calc(2rem-1.5px)] bg-panel p-3">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[1.55rem]">
                      <img
                        src={featured.image}
                        alt={`Poster ${featured.title} — ${featured.artist}`}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-void via-void/25 to-transparent" />

                      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-mist/15 bg-void/60 px-3 py-1.5 backdrop-blur">
                        <span className="font-display text-lg font-extrabold leading-none text-lime">
                          {featured.day}
                        </span>
                        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-mist">
                          {featured.month}
                        </span>
                      </div>

                      <span
                        className={`absolute right-4 top-4 rounded-full px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] ${
                          featured.isSoldOut
                            ? "bg-mist/15 text-mist backdrop-blur"
                            : featured.salesStatus === "open"
                              ? "bg-lime text-void"
                              : "bg-mist/10 text-mist backdrop-blur"
                        }`}
                      >
                        {featured.isSoldOut
                          ? "Sold out"
                          : featured.salesStatus === "open"
                            ? "On sale"
                            : "Closed"}
                      </span>

                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-lime">
                          {featured.artist}
                        </p>
                        <h2 className="mt-1.5 font-display text-2xl font-extrabold leading-[1.05] tracking-tight text-mist sm:text-3xl">
                          {featured.title}
                        </h2>
                        <p className="mt-2 text-xs text-mist-soft sm:text-sm">
                          {featured.venue} · {featured.city}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-end justify-between gap-3 px-2 pb-1 pt-4">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-muted">
                          Mulai dari
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold leading-none text-lime">
                          {featured.priceFrom > 0
                            ? formatIDR(featured.priceFrom)
                            : "Segera"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-muted">
                          Tanggal
                        </p>
                        <p className="mt-1 text-sm font-semibold text-mist">
                          {formatDate(featured.date)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Concert switcher */}
                {concerts.length > 1 && (
                  <div className="mt-5">
                    <p className="label-mono mb-2 text-mist-muted">
                      Pilih konser ({concerts.length})
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {concerts.map((item, index) => {
                        const active = item.id === featured.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectConcert(item)}
                            aria-pressed={active}
                            className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-left transition-all ${
                              active
                                ? "border-lime bg-lime text-void"
                                : "border-line bg-mist/[0.04] text-mist-soft hover:border-line-strong hover:text-mist"
                            }`}
                          >
                            <span
                              className={`font-mono text-[10px] font-bold ${
                                active ? "text-void/60" : "text-lime"
                              }`}
                            >
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="max-w-[150px] truncate text-xs font-semibold">
                              {item.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-mist-muted">
                  {totalRemaining.toLocaleString("id-ID")} tiket tersisa di
                  seluruh konser Festivo.
                </p>
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* Oversized watermark */}
      <div
        aria-hidden
        className="pointer-events-none relative select-none overflow-hidden"
      >
        <p className="whitespace-nowrap text-center font-display text-[17vw] font-black uppercase leading-[0.85] tracking-[-0.04em] text-outline">
          FESTIVO
        </p>
      </div>
    </section>
  );
}
