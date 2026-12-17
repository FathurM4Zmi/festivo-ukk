"use client";

import { motion } from "framer-motion";
import { formatDate, formatIDR, type Concert } from "@/lib/data";
import { useConcerts } from "@/lib/concert-context";
import MaskedHeading from "./MaskedHeading";

export default function Lineup() {
  const { concerts, concert, loading, error, selectConcert } = useConcerts();

  const pick = (item: Concert) => {
    selectConcert(item);
    document.getElementById("tiket")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="konser"
      className="relative overflow-hidden bg-void py-20 sm:py-28"
      aria-label="Daftar konser"
    >
      <div className="pointer-events-none absolute -left-40 top-1/4 size-[420px] rounded-full bg-violet/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 size-[360px] rounded-full bg-magenta/15 blur-[140px]" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-mist/[0.04] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-lime">
              <span className="font-bold">01</span>
              <span className="size-1 rounded-full bg-lime" />
              Daftar Konser
            </span>
            <MaskedHeading
              className="mt-5 font-display text-[clamp(2rem,5.6vw,4.6rem)] font-black uppercase leading-[0.95] tracking-[-0.03em] text-mist"
              lines={[
                "Jadwal yang",
                <span
                  key="accent"
                  className="bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent"
                >
                  sudah pasti.
                </span>,
              ]}
            />
          </div>
          <div className="max-w-sm md:text-right">
            <p className="text-sm leading-relaxed text-mist-soft">
              {concerts.length > 0
                ? `${concerts.length} konser tercatat di Festivo. Pilih satu untuk melihat kelas tiket dan detail panggungnya.`
                : "Konser yang dipublikasikan admin akan muncul otomatis di sini."}
            </p>
            <p className="label-mono mt-3 text-mist-muted">
              Sumber: GET /api/events
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-[440px] animate-pulse rounded-[1.75rem] border border-line bg-panel"
              />
            ))}
          </div>
        ) : error ? (
          <div className="glass-panel mt-10 rounded-3xl p-8">
            <p className="label-mono text-magenta">Gagal memuat konser</p>
            <p className="mt-2 font-display text-xl font-bold text-mist">
              {error}
            </p>
          </div>
        ) : concerts.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-line-strong bg-panel/60 p-12 text-center">
            <p className="font-display text-xl font-bold text-mist">
              Belum ada konser yang tersedia.
            </p>
            <p className="mt-2 text-sm text-mist-soft">
              Tambahkan konser lewat panel admin Festivo, lalu muat ulang
              halaman ini.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {concerts.map((item, index) => {
              const active = concert?.id === item.id;
              const soldOut = item.isSoldOut;
              const open = item.salesStatus === "open" && !soldOut;

              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{
                    duration: 0.55,
                    delay: (index % 3) * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`group relative flex flex-col overflow-hidden rounded-[1.75rem] border bg-panel/80 backdrop-blur transition-all duration-300 hover:-translate-y-1.5 ${
                    active
                      ? "border-lime/70 shadow-hard-flame"
                      : "border-line hover:border-violet/60 hover:shadow-hard-sm"
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={item.image}
                      alt={`Poster ${item.title} — ${item.artist}`}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/10 to-transparent" />

                    <span className="absolute left-3.5 top-3.5 rounded-full border border-mist/15 bg-void/60 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-mist backdrop-blur">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span
                      className={`absolute right-3.5 top-3.5 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] ${
                        open
                          ? "bg-lime text-void"
                          : soldOut
                            ? "bg-magenta text-mist"
                            : "bg-mist/15 text-mist backdrop-blur"
                      }`}
                    >
                      {soldOut ? "Sold out" : open ? "On sale" : "Closed"}
                    </span>

                    <div className="absolute bottom-3.5 left-3.5 flex items-center gap-2 rounded-full bg-void/70 px-3 py-1.5 backdrop-blur">
                      <span className="font-display text-xl font-extrabold leading-none text-mist">
                        {item.day}
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-lime">
                        {item.month}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-lime">
                      {item.artist}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold leading-tight tracking-tight text-mist">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs text-mist-soft">
                      {item.venue} · {item.city}
                    </p>
                    <p className="mt-0.5 text-xs text-mist-muted">
                      {formatDate(item.date)}
                    </p>

                    {/* Sales progress */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-mist-soft">
                        <span>Terjual {Math.round(item.percentSold)}%</span>
                        <span>{item.remaining.toLocaleString("id-ID")} sisa</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet via-magenta to-lime"
                          style={{
                            width: `${Math.min(100, Math.max(0, item.percentSold))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                      <div>
                        <p className="label-mono text-mist-muted">Mulai dari</p>
                        <p className="font-display text-lg font-extrabold leading-tight text-mist">
                          {item.priceFrom > 0
                            ? formatIDR(item.priceFrom)
                            : "Segera"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => pick(item)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-mist px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-void transition-all hover:bg-lime hover:shadow-[0_0_24px_-4px_rgba(215,255,79,0.8)]"
                      >
                        Pilih
                        <svg
                          viewBox="0 0 24 24"
                          className="size-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                        >
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {active && (
                    <span className="bg-lime px-3 py-1.5 text-center font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-void">
                      Sedang ditampilkan di bawah
                    </span>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
