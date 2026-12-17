"use client";

import { motion } from "framer-motion";
import { formatDate, formatIDR } from "@/lib/data";
import { useConcerts } from "@/lib/concert-context";
import MaskedHeading from "./MaskedHeading";

const STOCK_META = {
  available: { label: "Tersedia", chip: "bg-lime/15 text-lime border-lime/40" },
  fast: { label: "Hampir habis", chip: "bg-magenta/15 text-magenta border-magenta/40" },
  sold: { label: "Habis", chip: "bg-mist/10 text-mist-muted border-line" },
} as const;

const ZONE_META = [
  { label: "Baris terdepan", hint: "Paling dekat panggung", distance: "± 5 m" },
  { label: "Area tengah", hint: "Pandangan seimbang", distance: "± 20 m" },
  { label: "Tribun belakang", hint: "Lihat panggung menyeluruh", distance: "± 40 m" },
] as const;

const zoneFor = (index: number, total: number) =>
  total <= 1 ? 0 : Math.min(2, Math.floor((index * 3) / total));

export default function TicketTiers() {
  const {
    concert,
    detail,
    tiers,
    tier: selected,
    selectTier,
    detailLoading,
  } = useConcerts();

  const ranked = [...tiers].sort((a, b) => b.price - a.price);
  const selectedRank = selected
    ? Math.max(0, ranked.findIndex((item) => item.id === selected.id))
    : 0;
  const zone = ZONE_META[zoneFor(selectedRank, Math.max(1, tiers.length))];
  const totalRemaining = tiers.reduce((sum, item) => sum + item.remaining, 0);

  return (
    <section
      id="tiket"
      className="relative overflow-hidden bg-panel py-20 sm:py-28"
      aria-label="Kategori tiket"
    >
      <div className="pointer-events-none absolute right-0 top-0 size-[420px] rounded-full bg-cyan/10 blur-[140px]" />
      <div className="pointer-events-none absolute -left-32 bottom-10 size-[360px] rounded-full bg-violet/25 blur-[140px]" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-mist/[0.04] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan">
              <span className="font-bold">02</span>
              <span className="size-1 rounded-full bg-cyan" />
              Kategori Tiket
            </span>
            <MaskedHeading
              className="mt-5 font-display text-[clamp(2rem,5.6vw,4.6rem)] font-black uppercase leading-[0.95] tracking-[-0.03em] text-mist"
              lines={[
                "Pilih kelas,",
                <span
                  key="accent"
                  className="bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent"
                >
                  tentukan posisimu.
                </span>,
              ]}
            />
          </div>
          <div className="max-w-sm md:text-right">
            <p className="text-sm leading-relaxed text-mist-soft">
              {concert
                ? `Harga, kuota, dan sisa tiket ${concert.title} — ${concert.artist} diperbarui langsung dari database.`
                : "Harga dan ketersediaan tiket diperbarui langsung dari database."}
            </p>
            <p className="label-mono mt-3 text-mist-muted">
              Sumber: GET /api/events/:id
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          {/* Tier list */}
          <div>
            {detailLoading && tiers.length === 0 ? (
              <div className="glass-panel rounded-3xl p-10 text-center">
                <p className="label-mono animate-pulse text-mist-soft">
                  Memuat kategori tiket…
                </p>
              </div>
            ) : tiers.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-line-strong bg-mist/[0.03] p-10 text-center">
                <p className="font-display text-xl font-bold text-mist">
                  Belum ada kategori tiket
                </p>
                <p className="mt-2 text-sm text-mist-soft">
                  Konser ini belum memiliki kelas tiket yang dipublikasikan.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {tiers.map((item, index) => {
                  const active = selected?.id === item.id;
                  const stock = STOCK_META[item.stock];
                  const soldOut = item.stock === "sold";
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-60px" }}
                      transition={{
                        duration: 0.5,
                        delay: index * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={() => selectTier(item)}
                      aria-pressed={active}
                      className={`group relative w-full rounded-[1.5rem] border p-5 text-left transition-all duration-300 sm:p-6 ${
                        active
                          ? "border-lime/70 bg-gradient-to-br from-violet/25 via-panel-2 to-panel shadow-hard-flame"
                          : "border-line bg-mist/[0.035] hover:-translate-y-0.5 hover:border-violet/60 hover:bg-mist/[0.06]"
                      } ${soldOut ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <span
                            className={`grid size-9 shrink-0 place-items-center rounded-xl font-mono text-[11px] font-bold ${
                              active
                                ? "bg-lime text-void"
                                : "border border-line bg-mist/[0.04] text-mist-soft"
                            }`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <h3 className="font-display text-xl font-extrabold leading-none tracking-tight text-mist sm:text-2xl">
                              {item.name}
                            </h3>
                            <p className="mt-2 max-w-md text-xs leading-relaxed text-mist-soft sm:text-sm">
                              {item.tagline}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] ${stock.chip}`}
                        >
                          {stock.label}
                        </span>
                      </div>

                      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <p className="label-mono text-mist-muted">
                            Harga per tiket
                          </p>
                          <p
                            className={`mt-1 font-display text-2xl font-extrabold leading-none tracking-tight sm:text-3xl ${
                              active ? "text-lime" : "text-mist"
                            }`}
                          >
                            {formatIDR(item.price)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="label-mono text-mist-muted">
                            Sisa kuota
                          </p>
                          <p className="mt-1 font-mono text-sm font-bold text-mist">
                            {item.remaining.toLocaleString("id-ID")} tiket
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet via-magenta to-lime"
                            style={{
                              width: `${Math.min(100, Math.max(0, item.percentSold))}%`,
                            }}
                          />
                        </div>
                        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-mist-muted">
                          {Math.round(item.percentSold)}% terjual ·{" "}
                          {soldOut
                            ? "stok habis"
                            : active
                              ? "dipilih"
                              : "klik untuk lihat posisi"}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ticket stub summary */}
          <div className="lg:sticky lg:top-24 lg:h-fit">
            <div className="rounded-[1.75rem] bg-gradient-to-br from-violet/70 via-magenta/40 to-lime/60 p-[1.5px] shadow-hard">
              <div className="overflow-hidden rounded-[calc(1.75rem-1.5px)] bg-panel">
                <div className="flex items-center justify-between bg-gradient-to-r from-violet/30 to-magenta/20 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/festivo-logo.png"
                      alt="Festivo"
                      className="h-9 w-auto object-contain"
                    />
                  </div>
                  <span className="label-mono text-mist-soft">
                    E-Ticket Preview
                  </span>
                </div>

                <div className="px-5 py-5 sm:px-6">
                  <p className="label-mono text-lime">Konser terpilih</p>
                  <h3 className="mt-1.5 font-display text-2xl font-extrabold leading-[1.05] tracking-tight text-mist">
                    {concert?.title ?? "Pilih konser"}
                  </h3>
                  <p className="mt-2 text-sm text-mist-soft">
                    {concert?.artist ?? "—"}
                  </p>

                  <dl className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      {
                        label: "Kategori",
                        value: selected?.name ?? "—",
                        accent: false,
                      },
                      {
                        label: "Harga",
                        value: selected ? formatIDR(selected.price) : "—",
                        accent: true,
                      },
                      {
                        label: "Tanggal",
                        value: concert ? formatDate(concert.date) : "—",
                        accent: false,
                      },
                      {
                        label: "Lokasi",
                        value: concert
                          ? `${concert.venue}, ${concert.city}`
                          : "—",
                        accent: false,
                      },
                    ].map((cell) => (
                      <div
                        key={cell.label}
                        className="rounded-2xl border border-line bg-mist/[0.04] px-3.5 py-3"
                      >
                        <dt className="label-mono text-mist-muted">
                          {cell.label}
                        </dt>
                        <dd
                          className={`mt-1 text-sm font-bold leading-snug ${
                            cell.accent ? "text-lime" : "text-mist"
                          }`}
                        >
                          {cell.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Stage position */}
                  <div className="mt-5 rounded-2xl border border-line bg-void/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="label-mono text-mist-muted">
                        Posisi di venue
                      </span>
                      <span className="rounded-full bg-lime/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-lime">
                        {zone.label}
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 360 210"
                      className="mt-4 w-full"
                      role="img"
                      aria-label="Peta posisi kategori terhadap panggung"
                    >
                      <defs>
                        <linearGradient id="stageGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#7c5cff" />
                          <stop offset="55%" stopColor="#ff3d9a" />
                          <stop offset="100%" stopColor="#d7ff4f" />
                        </linearGradient>
                      </defs>
                      <rect
                        x="70"
                        y="10"
                        width="220"
                        height="28"
                        rx="14"
                        fill="url(#stageGrad)"
                      />
                      <text
                        x="180"
                        y="28"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#06050d"
                        letterSpacing="3"
                      >
                        PANGGUNG
                      </text>
                      {[0, 1, 2].map((row) => {
                        const activeRow =
                          row === zoneFor(selectedRank, Math.max(1, tiers.length));
                        const inset = 18 + row * 28;
                        return (
                          <g key={row}>
                            <rect
                              x={inset}
                              y={58 + row * 42}
                              width={360 - inset * 2}
                              height={30}
                              rx="12"
                              fill={activeRow ? "var(--c-lime)" : "var(--c-mist)"}
                              fillOpacity={activeRow ? 1 : 0.06}
                              stroke={activeRow ? "var(--c-lime)" : "var(--c-line-strong)"}
                              strokeWidth="1"
                              strokeDasharray={activeRow ? "0" : "4 4"}
                            />
                            <text
                              x="180"
                              y={77 + row * 42}
                              textAnchor="middle"
                              fontSize="9"
                              fontWeight="700"
                              letterSpacing="1.4"
                              fill={activeRow ? "#06050d" : "var(--c-mist-soft)"}
                            >
                              {ZONE_META[row].label.toUpperCase()} ·{" "}
                              {ZONE_META[row].distance}
                            </text>
                          </g>
                        );
                      })}
                      <line
                        x1="20"
                        y1="190"
                        x2="340"
                        y2="190"
                        stroke="var(--c-line-strong)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <text
                        x="180"
                        y="204"
                        textAnchor="middle"
                        fontSize="8"
                        letterSpacing="2.4"
                        fill="var(--c-mist-muted)"
                      >
                        PINTU MASUK
                      </text>
                    </svg>

                    <p className="mt-2 text-center text-[11px] text-mist-soft">
                      {zone.hint} · {zone.distance} dari panggung
                    </p>
                  </div>

                  {selected && (
                    <ul className="mt-5 space-y-2">
                      {selected.perks.map((perk) => (
                        <li
                          key={perk}
                          className="flex items-start gap-2.5 text-xs text-mist-soft"
                        >
                          <span className="mt-0.5 font-mono text-lime">+</span>
                          {perk}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4 font-mono text-[11px] uppercase tracking-[0.1em]">
                    <span className="text-mist-muted">Total sisa kuota</span>
                    <span className="font-bold text-lime">
                      {tiers.length
                        ? `${totalRemaining.toLocaleString("id-ID")} tiket`
                        : "—"}
                    </span>
                  </div>
                </div>

                <div className="border-t border-dashed border-line px-5 py-4 text-[11px] leading-relaxed text-mist-soft">
                  Halaman ini hanya menampilkan informasi. Pembelian tiket
                  dilakukan melalui aplikasi mobile{" "}
                  <span className="font-semibold text-lime">Festivo</span>.
                </div>
              </div>
            </div>

            {detail?.artists && detail.artists.length > 0 && (
              <p className="mt-4 text-xs text-mist-muted">
                Line-up:{" "}
                <span className="font-semibold text-mist-soft">
                  {detail.artists.map((artist) => artist.name).join(" · ")}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
