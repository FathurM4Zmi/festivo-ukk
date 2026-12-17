"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, openDashboardStream, type LiveStatus } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { compactRupiah, formatDateTime, percent, rupiah, statusLabel } from "@/lib/format";
import type { AnalyticsData, DashboardData, OrderStatus } from "@/lib/types";
import { Alert, EmptyState, Loading, Progress } from "@/components/ui";
import { AreaTrend, DonutChart } from "@/components/charts";
import {
  IconAlert,
  IconArrowLeft,
  IconChevronRight,
  IconClock,
  IconReceipt,
  IconTicket,
  IconTrend,
  IconUsers,
  IconWallet,
} from "@/components/icons";

const statusColors: Record<OrderStatus, string> = {
  pending: "#f59e0b",
  waiting_verification: "#6d4aff",
  paid: "#10b981",
  rejected: "#f43f5e",
  cancelled: "#9d98b8",
};

const liveCopy: Record<LiveStatus, { text: string; dot: string; badge: string }> = {
  connecting: { text: "Menghubungkan", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  live: { text: "Live", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  offline: { text: "Terputus", dot: "bg-rose-500", badge: "bg-rose-50 text-rose-700 ring-rose-200" },
};

/* Kotak informasi untuk diagram alur */
function FlowBox({
  step,
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  step: string;
  label: string;
  value: string;
  hint: string;
  icon: (props: { className?: string }) => React.ReactNode;
  accent: "violet" | "cyan" | "lime" | "magenta";
}) {
  const accents = {
    violet: {
      bar: "from-[#6d4aff] to-[#a78bfa]",
      icon: "bg-[#efeaff] text-[#6d4aff]",
      value: "text-[#17142b]",
      glow: "hover:shadow-[0_18px_40px_-22px_rgba(109,74,255,0.75)]",
    },
    cyan: {
      bar: "from-[#3de0ff] to-[#6d4aff]",
      icon: "bg-[#e2fbff] text-[#0891b2]",
      value: "text-[#17142b]",
      glow: "hover:shadow-[0_18px_40px_-22px_rgba(8,145,178,0.6)]",
    },
    lime: {
      bar: "from-[#b9e62e] to-[#3de0ff]",
      icon: "bg-[#f2ffd1] text-[#5b8a00]",
      value: "text-[#17142b]",
      glow: "hover:shadow-[0_18px_40px_-22px_rgba(120,170,0,0.6)]",
    },
    magenta: {
      bar: "from-[#ff3d9a] to-[#ff8a5c]",
      icon: "bg-[#ffe8f3] text-[#d61f7a]",
      value: "text-[#17142b]",
      glow: "hover:shadow-[0_18px_40px_-22px_rgba(255,61,154,0.65)]",
    },
  }[accent];

  return (
    <div
      className={`relative flex-1 overflow-hidden rounded-2xl border border-[#e6e1f5] bg-white p-4 transition-all ${accents.glow}`}
    >
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accents.bar}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9d98b8]">
            {step}
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#5b5678]">{label}</p>
        </div>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${accents.icon}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className={`mt-3 font-display text-xl font-extrabold leading-none tracking-tight sm:text-2xl ${accents.value}`}>
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-[#8d88a8]">{hint}</p>
    </div>
  );
}

/* Kotak KPI kecil */
function InfoBox({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: (props: { className?: string }) => React.ReactNode;
  tone: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#e6e1f5] bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#c9bcff] hover:shadow-[0_16px_36px_-22px_rgba(109,74,255,0.55)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8d88a8]">{label}</p>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2.5 font-display text-lg font-extrabold tracking-tight text-[#17142b]">{value}</p>
      <p className="mt-1 text-[11px] text-[#9d98b8]">{hint}</p>
    </div>
  );
}

function Connector({ label }: { label?: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center lg:flex-col">
      {/* Mobile: panah ke bawah */}
      <div className="flex flex-col items-center py-1 lg:hidden">
        <span className="h-4 w-px bg-gradient-to-b from-[#6d4aff] to-[#ff3d9a]" />
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#ff3d9a]" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      {/* Desktop: panah ke kanan */}
      <div className="hidden items-center lg:flex">
        <span className="h-px w-6 bg-gradient-to-r from-[#6d4aff] to-[#ff3d9a]" />
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#ff3d9a]" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </div>
      {label && (
        <span className="hidden rounded-full bg-[#f4f1ff] px-2 py-0.5 font-mono text-[9px] uppercase tracking-wide text-[#6d4aff] lg:mt-1.5 lg:inline-block">
          {label}
        </span>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState<LiveStatus>("connecting");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const user = getUser();

  useEffect(() => {
    apiFetch<{ data: DashboardData }>("/dashboard")
      .then((res) => {
        setData(res.data);
        setUpdatedAt(new Date());
      })
      .catch((err) => setError(err.message));

    const loadAnalytics = () =>
      apiFetch<{ data: AnalyticsData }>("/dashboard/analytics")
        .then((res) => setAnalytics(res.data))
        .catch(() => setAnalytics(null));

    loadAnalytics();
    const analyticsTimer = setInterval(loadAnalytics, 30000);

    // Realtime: snapshot dashboard dikirim backend tiap 5 detik.
    const stop = openDashboardStream(
      (snapshot) => {
        setData(snapshot as unknown as DashboardData);
        setUpdatedAt(snapshot.server_time ? new Date(snapshot.server_time) : new Date());
      },
      setLive
    );

    return () => {
      stop();
      clearInterval(analyticsTimer);
    };
  }, []);

  // Selalu tampilkan 6 bulan terakhir, termasuk bulan tanpa pendapatan.
  const months = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const found = data.revenue_by_month.find((m) => m.period === key);
      return {
        key,
        label: date.toLocaleDateString("id-ID", { month: "short" }),
        revenue: found?.revenue || 0,
      };
    });
  }, [data]);

  const hourlyMax = useMemo(
    () => Math.max(...(analytics?.hourly.map((h) => h.total_order) || [0]), 1),
    [analytics]
  );

  if (error) return <Alert type="error" message={error} />;
  if (!data) return <Loading />;

  const { stats } = data;
  const maxRevenue = Math.max(...months.map((m) => m.revenue), 1);
  const liveMeta = liveCopy[live];
  const kpi = analytics?.kpi;

  const donutSegments = (analytics?.status_distribution || []).map((item) => ({
    label: statusLabel[item.status]?.text || item.status,
    value: item.total,
    color: statusColors[item.status],
  }));

  const flowBoxes = [
    {
      step: "01 · Sumber",
      label: "Konser Terdaftar",
      value: stats.events_total.toLocaleString("id-ID"),
      hint: `${stats.artists_total} artis di line-up`,
      icon: IconTicket,
      accent: "violet" as const,
    },
    {
      step: "02 · Kapasitas",
      label: "Total Kuota Tiket",
      value: stats.tickets_quota.toLocaleString("id-ID"),
      hint: "seluruh kelas tiket",
      icon: IconUsers,
      accent: "cyan" as const,
    },
    {
      step: "03 · Terjual",
      label: "Tiket Terjual",
      value: stats.tickets_sold.toLocaleString("id-ID"),
      hint: `${percent(stats.tickets_sold, stats.tickets_quota)}% dari kuota`,
      icon: IconTicket,
      accent: "lime" as const,
    },
    {
      step: "04 · Hasil",
      label: "Total Pendapatan",
      value: rupiah(stats.revenue),
      hint: `${stats.paid_orders} pesanan lunas`,
      icon: IconWallet,
      accent: "magenta" as const,
    },
  ];

  const kpiBoxes = [
    ...(kpi
      ? [
          {
            label: "Rata-rata Nilai Pesanan",
            value: rupiah(kpi.avg_order_value),
            hint: "per pesanan lunas",
            icon: IconWallet,
            tone: "bg-[#efeaff] text-[#6d4aff]",
          },
          {
            label: "Tingkat Konversi",
            value: `${kpi.conversion_rate}%`,
            hint: "pesanan menjadi lunas",
            icon: IconTrend,
            tone: "bg-[#e2fbff] text-[#0891b2]",
          },
          {
            label: "Tiket Hari Ini",
            value: kpi.tickets_today.toLocaleString("id-ID"),
            hint: `${compactRupiah(kpi.revenue_today)} pendapatan`,
            icon: IconTicket,
            tone: "bg-[#f2ffd1] text-[#5b8a00]",
          },
          {
            label: "Jam Paling Ramai",
            value: kpi.peak_hour_label,
            hint: `${kpi.peak_hour_orders} pesanan / 30 hari`,
            icon: IconClock,
            tone: "bg-[#ffe8f3] text-[#d61f7a]",
          },
        ]
      : []),
    {
      label: "Total Pesanan",
      value: stats.orders_total.toLocaleString("id-ID"),
      hint: `${stats.pending_payment} belum dibayar`,
      icon: IconReceipt,
      tone: "bg-[#efeaff] text-[#6d4aff]",
    },
    {
      label: "Menunggu Verifikasi",
      value: stats.pending_verification.toLocaleString("id-ID"),
      hint: "perlu ditinjau admin",
      icon: IconAlert,
      tone: "bg-amber-50 text-amber-600",
    },
    {
      label: "Pelanggan Terdaftar",
      value: stats.customers_total.toLocaleString("id-ID"),
      hint: "akun aplikasi mobile",
      icon: IconUsers,
      tone: "bg-[#e2fbff] text-[#0891b2]",
    },
    {
      label: "Total Artis",
      value: stats.artists_total.toLocaleString("id-ID"),
      hint: "musisi & penyanyi",
      icon: IconUsers,
      tone: "bg-[#ffe8f3] text-[#d61f7a]",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-[#17142b]">
              Selamat datang, {user?.name || "Admin"}
            </h2>
            <span className={`badge ${liveMeta.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${liveMeta.dot}`} />
              {liveMeta.text}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#7a7596]">
            {stats.pending_verification} pembayaran menunggu verifikasi dan {stats.events_total} konser terdaftar.
          </p>
          <p className="mt-1 text-[11px] text-[#9d98b8]">
            Diperbarui otomatis setiap 5 detik
            {updatedAt ? ` · terakhir ${updatedAt.toLocaleTimeString("id-ID")}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href="/admin/orders?status=waiting_verification" className="btn-ghost">
            <IconAlert className="h-4 w-4" /> Verifikasi
          </Link>
          <Link href="/admin/events" className="btn-primary">
            Kelola Konser <IconChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* DIAGRAM ALUR PENJUALAN */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[#6d4aff]/10 blur-[60px]" />
        <div className="relative mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6d4aff]">
              Diagram · Alur Penjualan
            </p>
            <h3 className="mt-1 font-display text-lg font-extrabold tracking-tight text-[#17142b]">
              Dari konser sampai pendapatan
            </h3>
          </div>
          <span className="badge bg-[#efeaff] text-[#5a37e8] ring-[#d9d0ff]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#6d4aff]" /> Realtime
          </span>
        </div>

        <div className="relative flex flex-col items-stretch gap-1 lg:flex-row lg:items-center lg:gap-0">
          {flowBoxes.map((box, index) => (
            <div key={box.label} className="flex flex-1 flex-col items-stretch lg:flex-row lg:items-center">
              <FlowBox {...box} />
              {index < flowBoxes.length - 1 && <Connector />}
            </div>
          ))}
        </div>

        {/* Progress bar kapasitas */}
        <div className="relative mt-5 rounded-2xl border border-[#e6e1f5] bg-[#faf9ff] px-4 py-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#5b5678]">Kapasitas tiket terjual</span>
            <span className="font-display text-sm font-extrabold text-[#6d4aff]">
              {percent(stats.tickets_sold, stats.tickets_quota)}%
            </span>
          </div>
          <Progress value={percent(stats.tickets_sold, stats.tickets_quota)} className="mt-2" />
        </div>
      </section>

      {/* KOTAK-KOTAK KPI */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-gradient-to-b from-[#6d4aff] to-[#ff3d9a]" />
          <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-[#17142b]">
            Kotak Informasi
          </h3>
          <span className="text-[11px] text-[#9d98b8]">· satu kotak satu informasi</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpiBoxes.map((item) => (
            <InfoBox key={item.label} {...item} />
          ))}
        </div>
      </section>

      {/* Baris diagram 1 */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        {/* Penjualan per konser */}
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-[#e6e1f5] px-5 py-4">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[#17142b]">Penjualan per Konser</h3>
              <p className="text-[11px] text-[#8d88a8]">Tiket terjual terhadap total kuota</p>
            </div>
            <Link href="/admin/events" className="text-xs font-semibold text-[#6d4aff] hover:text-[#5a37e8]">
              Lihat semua
            </Link>
          </div>

          <div className="space-y-3 p-4 sm:p-5">
            {data.sales_per_event.length === 0 && (
              <EmptyState icon={<IconTicket />} title="Belum ada data konser" />
            )}
            {data.sales_per_event.map((event) => {
              const pct = percent(event.sold, event.quota);
              return (
                <div
                  key={event.id}
                  className="rounded-2xl border border-[#e6e1f5] bg-[#faf9ff] p-4 transition hover:border-[#c9bcff]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#17142b]">{event.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#8d88a8]">
                        {event.city} · {event.sold.toLocaleString("id-ID")} / {event.quota.toLocaleString("id-ID")} tiket
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-600">{compactRupiah(event.revenue)}</p>
                      <p className="text-[11px] text-[#8d88a8]">{pct}% terjual</p>
                    </div>
                  </div>
                  <Progress value={pct} className="mt-3" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Distribusi status */}
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="font-display text-sm font-extrabold text-[#17142b]">Distribusi Status</h3>
            <p className="text-[11px] text-[#8d88a8]">Komposisi seluruh pesanan</p>
          </div>

          {!analytics ? (
            <Loading label="Memuat analitik..." />
          ) : (
            <div className="flex flex-col items-center gap-4">
              <DonutChart
                segments={donutSegments}
                centerLabel="total pesanan"
                centerValue={analytics.status_distribution
                  .reduce((sum, item) => sum + item.total, 0)
                  .toLocaleString("id-ID")}
              />
              <div className="grid w-full grid-cols-1 gap-1.5">
                {donutSegments.map((segment) => (
                  <div
                    key={segment.label}
                    className="flex items-center gap-2.5 rounded-xl border border-[#e6e1f5] bg-[#faf9ff] px-3 py-2 text-xs"
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: segment.color }} />
                    <span className="flex-1 text-[#5b5678]">{segment.label}</span>
                    <span className="font-semibold text-[#17142b]">{segment.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Baris diagram 2 */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        {/* Jam ramai */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[#17142b]">Jam Ramai Pembelian</h3>
              <p className="text-[11px] text-[#8d88a8]">Jumlah pesanan per jam, 30 hari terakhir</p>
            </div>
            {kpi && (
              <span className="badge bg-amber-50 text-amber-700 ring-amber-200">
                <IconClock className="h-3 w-3" /> Puncak {kpi.peak_hour_label}
              </span>
            )}
          </div>

          {!analytics ? (
            <Loading label="Memuat analitik..." />
          ) : (
            <div className="flex h-40 items-end gap-[3px] sm:gap-1.5">
              {analytics.hourly.map((point) => {
                const ratio = point.total_order / hourlyMax;
                const isPeak = kpi?.peak_hour === point.hour && point.total_order > 0;
                return (
                  <div key={point.hour} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[9px] font-semibold text-[#6d4aff] opacity-0 transition group-hover:opacity-100">
                      {point.total_order}
                    </span>
                    <div className="relative flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-500 ${
                          isPeak ? "ring-2 ring-amber-300" : ""
                        }`}
                        style={{
                          height: point.total_order > 0 ? `${Math.max(ratio * 100, 8)}%` : "3px",
                          background: point.total_order > 0
                            ? isPeak
                              ? "linear-gradient(180deg,#ff3d9a,#ff8a5c)"
                              : "linear-gradient(180deg,#8b6cff,#6d4aff)"
                            : "#efeafc",
                        }}
                      />
                    </div>
                    <span
                      className={`text-[8px] sm:text-[9px] ${
                        isPeak ? "font-bold text-[#d61f7a]" : "text-[#9d98b8]"
                      }`}
                    >
                      {point.hour % 3 === 0 ? point.hour : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-[10px] text-[#9d98b8]">
            Sumbu horizontal menunjukkan jam (0-23). Batang terang = volume pesanan tinggi.
          </p>
        </div>

        {/* Prediksi sold out */}
        <div className="card overflow-hidden">
          <div className="border-b border-[#e6e1f5] px-5 py-4">
            <h3 className="font-display text-sm font-extrabold text-[#17142b]">Prediksi Sold Out</h3>
            <p className="text-[11px] text-[#8d88a8]">Berdasarkan kecepatan jual 7 hari</p>
          </div>
          <div className="divide-y divide-[#efecf9]">
            {!analytics && <Loading label="Memuat analitik..." />}
            {analytics && analytics.sold_out_forecast.length === 0 && (
              <EmptyState icon={<IconTrend />} title="Belum ada pergerakan penjualan" />
            )}
            {analytics?.sold_out_forecast.map((item) => {
              const slow = (item.days_left ?? 0) > 90;
              return (
                <div key={item.category_id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#17142b]">{item.category_name}</p>
                      <p className="truncate text-[11px] text-[#8d88a8]">{item.event_title}</p>
                    </div>
                    <span
                      className={`badge shrink-0 ${
                        slow
                          ? "bg-[#f4f1ff] text-[#5b5678] ring-[#e6e1f5]"
                          : (item.days_left ?? 99) <= 3
                            ? "bg-rose-50 text-rose-600 ring-rose-200"
                            : (item.days_left ?? 99) <= 7
                              ? "bg-amber-50 text-amber-700 ring-amber-200"
                              : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      }`}
                    >
                      {slow ? "stabil" : `${item.days_left} hari`}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#8d88a8]">
                    <span>
                      {item.remaining} sisa · {item.per_day}/hari
                    </span>
                    <span>{slow ? "penjualan lambat" : item.estimated_sold_out_at}</span>
                  </div>
                  <Progress value={item.percent_sold} className="mt-2" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Baris diagram 3 */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        {/* Tren 14 hari */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[#17142b]">Tren Pesanan 14 Hari</h3>
              <p className="text-[11px] text-[#8d88a8]">Jumlah pesanan masuk per hari</p>
            </div>
            <span className="badge bg-[#efeaff] text-[#5a37e8] ring-[#d9d0ff]">
              <IconTrend className="h-3 w-3" /> {analytics?.daily.reduce((sum, d) => sum + d.total_order, 0) || 0} pesanan
            </span>
          </div>
          {!analytics ? (
            <Loading label="Memuat analitik..." />
          ) : (
            <AreaTrend
              points={analytics.daily.map((day) => ({ label: day.label, value: day.total_order }))}
              color="#6d4aff"
            />
          )}
        </div>

        {/* Kuota hampir habis */}
        <div className="card overflow-hidden">
          <div className="border-b border-[#e6e1f5] px-5 py-4">
            <h3 className="font-display text-sm font-extrabold text-[#17142b]">Kuota Hampir Habis</h3>
            <p className="text-[11px] text-[#8d88a8]">Kelas tiket dengan sisa paling sedikit</p>
          </div>
          <div className="divide-y divide-[#efecf9]">
            {data.category_stock.length === 0 && (
              <EmptyState icon={<IconTicket />} title="Belum ada kelas tiket" />
            )}
            {data.category_stock.map((cat) => {
              const pct = percent(cat.sold, cat.quota);
              return (
                <div key={cat.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#17142b]">{cat.name}</p>
                      <p className="truncate text-[11px] text-[#8d88a8]">{cat.event_title}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        cat.remaining <= 20
                          ? "bg-rose-50 text-rose-600"
                          : cat.remaining <= 100
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {cat.remaining} sisa
                    </span>
                  </div>
                  <Progress value={pct} className="mt-2.5" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Baris diagram 4 */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* Grafik pendapatan */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[#17142b]">Pendapatan 6 Bulan Terakhir</h3>
              <p className="text-[11px] text-[#8d88a8]">Berdasarkan pesanan berstatus lunas</p>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">
              <IconTrend className="h-3 w-3" /> {rupiah(stats.revenue)}
            </span>
          </div>

          {months.length === 0 ? (
            <EmptyState icon={<IconTrend />} title="Belum ada pendapatan tercatat" />
          ) : (
            <div className="flex h-48 items-end gap-3 sm:gap-5">
              {months.map((month) => {
                const height = month.revenue > 0 ? Math.max(Math.round((month.revenue / maxRevenue) * 100), 8) : 0;
                return (
                  <div key={month.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[10px] font-semibold text-[#6d4aff] opacity-0 transition group-hover:opacity-100">
                      {compactRupiah(month.revenue)}
                    </span>
                    <div className="relative flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          month.revenue > 0
                            ? "bg-gradient-to-t from-[#6d4aff] via-[#a855f7] to-[#ff3d9a] group-hover:brightness-110"
                            : "bg-[#efeafc]"
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[11px] capitalize text-[#8d88a8]">{month.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ringkasan sistem */}
        <div className="card p-5">
          <h3 className="font-display text-sm font-extrabold text-[#17142b]">Ringkasan Sistem</h3>
          <p className="text-[11px] text-[#8d88a8]">Data master yang tersimpan</p>

          <div className="mt-4 grid grid-cols-1 gap-2.5">
            {[
              { label: "Total konser", value: stats.events_total, icon: IconTicket, href: "/admin/events", color: "bg-[#efeaff] text-[#6d4aff]" },
              { label: "Total artis", value: stats.artists_total, icon: IconUsers, href: "/admin/artists", color: "bg-[#e2fbff] text-[#0891b2]" },
              { label: "Pelanggan terdaftar", value: stats.customers_total, icon: IconUsers, href: "/admin/orders", color: "bg-[#f2ffd1] text-[#5b8a00]" },
              { label: "Pesanan lunas", value: stats.paid_orders, icon: IconReceipt, href: "/admin/orders?status=paid", color: "bg-[#ffe8f3] text-[#d61f7a]" },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <Link
                  key={row.label}
                  href={row.href}
                  className="flex items-center gap-3 rounded-2xl border border-[#e6e1f5] bg-[#faf9ff] px-3.5 py-3 transition hover:border-[#c9bcff] hover:bg-white"
                >
                  <span className={`grid h-9 w-9 place-items-center rounded-xl ${row.color}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-xs text-[#5b5678]">{row.label}</span>
                  <span className="font-display text-sm font-extrabold text-[#17142b]">{row.value}</span>
                  <IconArrowLeft className="h-3.5 w-3.5 rotate-180 text-[#b8b3cf]" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pesanan terbaru */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6e1f5] px-5 py-4">
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#17142b]">Pesanan Terbaru</h3>
            <p className="text-[11px] text-[#8d88a8]">5 transaksi terakhir dari pelanggan</p>
          </div>
          <Link href="/admin/orders" className="text-xs font-semibold text-[#6d4aff] hover:text-[#5a37e8]">
            Semua pesanan
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-[#e6e1f5]">
                <th className="th">Kode</th>
                <th className="th">Pelanggan</th>
                <th className="th">Konser</th>
                <th className="th">Total</th>
                <th className="th">Status</th>
                <th className="th">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efecf9]">
              {data.recent_orders.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon={<IconReceipt />} title="Belum ada pesanan" />
                  </td>
                </tr>
              )}
              {data.recent_orders.map((order) => {
                const status = statusLabel[order.status];
                return (
                  <tr key={order.id} className="transition hover:bg-[#faf9ff]">
                    <td className="td">
                      <Link href={`/admin/orders/${order.id}`} className="font-mono text-xs font-semibold text-[#6d4aff]">
                        {order.order_code}
                      </Link>
                    </td>
                    <td className="td">{order.customer_name}</td>
                    <td className="td max-w-[220px] truncate">{order.event_title}</td>
                    <td className="td font-semibold text-[#17142b]">{rupiah(order.total_amount)}</td>
                    <td className="td">
                      <span className={`badge ${status.className}`}>{status.text}</span>
                    </td>
                    <td className="td text-xs text-[#8d88a8]">{formatDateTime(order.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
