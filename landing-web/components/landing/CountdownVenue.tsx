"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { formatDate, formatIDR } from "@/lib/data";
import { useConcerts } from "@/lib/concert-context";
import MaskedHeading from "./MaskedHeading";

type TimeLeft = { days: number; hours: number; minutes: number; seconds: number };

const EMPTY: TimeLeft = { days: 0, hours: 0, minutes: 0, seconds: 0 };

function targetDate(value: string) {
  if (!value) return null;
  const normalized =
    value.length <= 10 ? `${value}T19:00:00+07:00` : value.replace(" ", "T");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function diff(target: Date): TimeLeft {
  const total = Math.max(0, target.getTime() - Date.now());
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total / 3_600_000) % 24),
    minutes: Math.floor((total / 60_000) % 60),
    seconds: Math.floor((total / 1000) % 60),
  };
}

export default function CountdownVenue() {
  const { concert, detail, tiers, detailLoading } = useConcerts();
  const [time, setTime] = useState<TimeLeft>(EMPTY);
  const [past, setPast] = useState(false);

  const target = concert ? targetDate(concert.date) : null;
  const targetKey = target?.getTime() ?? 0;

  useEffect(() => {
    if (!targetKey) return;
    const tick = () => {
      const date = new Date(targetKey);
      setPast(date.getTime() <= Date.now());
      setTime(diff(date));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [targetKey]);

  const description =
    detail?.description?.trim() ||
    (concert
      ? `${concert.title} bersama ${concert.artist} akan digelar di ${concert.venue}, ${concert.city}. Siapkan dirimu untuk malam penuh musik dari panggung Festivo.`
      : "Pilih konser terlebih dahulu untuk melihat detail panggungnya.");

  const totalQuota = detail?.total_quota ?? 0;
  const totalSold = detail?.total_sold ?? 0;
  const remaining = detail?.remaining ?? 0;
  const percentSold = detail?.percent_sold ?? 0;
  const artists = detail?.artists ?? [];
  const lowestPrice = tiers.length
    ? Math.min(...tiers.map((item) => item.price))
    : concert?.priceFrom ?? 0;

  const stats = [
    { label: "Total kuota", value: totalQuota.toLocaleString("id-ID") },
    { label: "Terjual", value: totalSold.toLocaleString("id-ID") },
    { label: "Tiket tersisa", value: remaining.toLocaleString("id-ID") },
    { label: "Terjual (%)", value: `${Math.round(percentSold)}%` },
  ];

  return (
    <section
      id="venue"
      className="relative overflow-hidden bg-void py-20 sm:py-28"
      aria-label="Detail konser dan venue"
    >
      <div className="pointer-events-none absolute left-1/2 top-10 size-[460px] -translate-x-1/2 rounded-full bg-magenta/15 blur-[150px]" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-mist/[0.04] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-magenta">
              <span className="font-bold">03</span>
              <span className="size-1 rounded-full bg-magenta" />
              Detail Konser &amp; Venue
            </span>
            <MaskedHeading
              className="mt-5 font-display text-[clamp(2rem,5.6vw,4.6rem)] font-black uppercase leading-[0.95] tracking-[-0.03em] text-mist"
              lines={[
                "Kenali",
                <span
                  key="accent"
                  className="bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent"
                >
                  panggungnya.
                </span>,
              ]}
            />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-mist-soft md:text-right">
            Deskripsi, line-up, kuota, dan hitung mundur diambil dari data
            konser yang sedang dipilih.
          </p>
        </div>

        {!concert ? (
          <div className="mt-10 rounded-3xl border border-dashed border-line-strong bg-mist/[0.03] p-12 text-center">
            <p className="font-display text-xl font-bold text-mist">
              Belum ada konser yang dipilih.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Poster */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="rounded-[1.75rem] bg-gradient-to-br from-violet via-magenta/60 to-lime p-[1.5px] shadow-hard">
                <div className="rounded-[calc(1.75rem-1.5px)] bg-panel p-3">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
                    <img
                      src={concert.image}
                      alt={`Poster ${concert.title} — ${concert.artist}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-void via-void/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-lime">
                        {concert.artist}
                      </p>
                      <h3 className="mt-1.5 font-display text-2xl font-extrabold leading-[1.05] tracking-tight text-mist sm:text-3xl">
                        {concert.title}
                      </h3>
                      <p className="mt-2 text-xs text-mist-soft">
                        {concert.venue} · {concert.city}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-2 pb-1 pt-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-mist-muted">
                      {concert.day} {concert.month} · {formatDate(concert.date)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${
                        concert.isSoldOut
                          ? "bg-magenta/20 text-magenta"
                          : concert.salesStatus === "open"
                            ? "bg-lime/15 text-lime"
                            : "bg-mist/10 text-mist-muted"
                      }`}
                    >
                      {concert.isSoldOut
                        ? "SOLD OUT"
                        : concert.salesStatus === "open"
                          ? "ON SALE"
                          : "CLOSED"}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Detail */}
            <div className="lg:col-span-7">
              <p className="text-lg leading-relaxed text-mist-soft sm:text-xl sm:leading-[1.6]">
                {description}
              </p>

              {detailLoading && !detail && (
                <p className="label-mono mt-4 animate-pulse text-mist-muted">
                  Memuat detail konser…
                </p>
              )}

              {/* Line-up */}
              <div className="mt-8">
                <p className="label-mono text-mist-muted">Line-up</p>
                {artists.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {artists.map((artist, index) => (
                      <span
                        key={artist.id}
                        className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-mist/[0.04] px-4 py-2 backdrop-blur"
                      >
                        <span className="font-mono text-[10px] text-lime">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="font-display text-sm font-bold leading-none text-mist">
                          {artist.name}
                        </span>
                        {artist.genre && (
                          <span className="text-[11px] text-mist-muted">
                            {artist.genre}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-mist-soft">
                    {concert.artist} — line-up lengkap akan segera diumumkan.
                  </p>
                )}
              </div>

              {/* Info boxes */}
              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="glass-panel rounded-2xl px-4 py-4">
                  <p className="label-mono text-mist-muted">Venue</p>
                  <p className="mt-1.5 font-display text-base font-bold leading-tight text-mist">
                    {concert.venue}
                  </p>
                </div>
                <div className="glass-panel rounded-2xl px-4 py-4">
                  <p className="label-mono text-mist-muted">Kota</p>
                  <p className="mt-1.5 font-display text-base font-bold leading-tight text-mist">
                    {concert.city}
                  </p>
                </div>
                <div className="glass-panel rounded-2xl px-4 py-4">
                  <p className="label-mono text-mist-muted">Harga mulai</p>
                  <p className="mt-1.5 font-display text-base font-bold leading-tight text-lime">
                    {lowestPrice > 0 ? formatIDR(lowestPrice) : "Segera"}
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="glass-panel mt-4 rounded-[1.5rem] p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <p className="label-mono text-mist-muted">Penjualan live</p>
                  <span className="flex items-center gap-2 rounded-full bg-lime/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-lime">
                    <span className="size-1.5 animate-pulse rounded-full bg-lime" />
                    Data backend
                  </span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-line bg-void/40 px-3.5 py-3"
                    >
                      <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-mist-muted">
                        {stat.label}
                      </dt>
                      <dd className="mt-1 font-display text-xl font-extrabold leading-none text-mist sm:text-2xl">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-mist/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet via-magenta to-lime transition-all duration-700"
                    style={{
                      width: `${Math.min(100, Math.max(0, percentSold))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Countdown */}
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <p className="label-mono text-mist-muted">
                    {past
                      ? "Konser telah berlangsung"
                      : "Hitung mundur menuju konser"}
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-mist-muted">
                    {formatDate(concert.date)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
                  <TimeCell value={time.days} label="Hari" />
                  <TimeCell value={time.hours} label="Jam" />
                  <TimeCell value={time.minutes} label="Menit" />
                  <TimeCell value={time.seconds} label="Detik" accent />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function TimeCell({
  value,
  label,
  accent,
}: {
  value: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl px-2 py-4 text-center sm:rounded-3xl ${
        accent
          ? "bg-gradient-to-br from-lime to-cyan text-void shadow-[0_0_36px_-10px_rgba(215,255,79,0.8)]"
          : "glass-panel text-mist"
      }`}
    >
      <span className="block font-display text-2xl font-extrabold tabular-nums leading-none sm:text-4xl">
        {String(value).padStart(2, "0")}
      </span>
      <span
        className={`mt-2 block font-mono text-[9px] uppercase tracking-[0.18em] ${
          accent ? "text-void/70" : "text-mist-muted"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
