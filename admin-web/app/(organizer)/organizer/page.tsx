"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { Alert, EmptyState, Loading } from "@/components/ui";
import { IconCalendar, IconCheck, IconClock, IconPlus, IconX } from "@/components/icons";

const statusStyle: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu review", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  approved: { label: "Disetujui", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Ditolak", className: "bg-rose-50 text-rose-700 ring-rose-200" },
};

export default function OrganizerDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    apiFetch<{ data: EventItem[] }>("/organizer/events")
      .then((res) => setEvents(res.data))
      .catch((err) => setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memuat data." }))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(
    () => ({
      total: events.length,
      pending: events.filter((e) => e.approval_status === "pending").length,
      approved: events.filter((e) => e.approval_status === "approved").length,
      rejected: events.filter((e) => e.approval_status === "rejected").length,
    }),
    [events]
  );

  const recent = events.slice(0, 5);

  return (
    <div className="space-y-5">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#17142b]">Ajukan konser baru</h2>
          <p className="mt-1 text-sm text-[#8d88a8]">
            Isi detail konser, lalu admin akan meninjau pengajuan Anda. Konser tampil di mobile setelah disetujui.
          </p>
        </div>
        <Link href="/organizer/events" className="btn-primary shrink-0">
          <IconPlus className="h-4 w-4" /> Ajukan Konser
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total pengajuan", value: counts.total, icon: IconCalendar, tone: "text-[#6d4aff] bg-[#efeaff]" },
          { label: "Menunggu", value: counts.pending, icon: IconClock, tone: "text-amber-600 bg-amber-50" },
          { label: "Disetujui", value: counts.approved, icon: IconCheck, tone: "text-emerald-600 bg-emerald-50" },
          { label: "Ditolak", value: counts.rejected, icon: IconX, tone: "text-rose-600 bg-rose-50" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 place-items-center rounded-lg ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-semibold text-[#17142b]">{item.value}</p>
                <p className="text-[12px] text-[#8d88a8]">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e6e1f5] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#17142b]">Pengajuan terbaru</h3>
          <Link href="/organizer/events" className="text-[12px] font-medium text-[#5a37e8] hover:underline">
            Lihat semua
          </Link>
        </div>

        {loading ? (
          <Loading />
        ) : recent.length === 0 ? (
          <EmptyState
            icon={<IconCalendar />}
            title="Belum ada pengajuan"
            description="Ajukan konser pertama Anda untuk mulai tampil di aplikasi mobile."
          />
        ) : (
          <ul className="divide-y divide-[#f6f4fd]">
            {recent.map((event) => {
              const status = statusStyle[event.approval_status];
              return (
                <li key={event.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md border border-[#e6e1f5] bg-[#f5f2ff]">
                    {event.poster_url ? (
                      <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-[#b8ac99]">
                        <IconCalendar className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#17142b]">{event.title}</p>
                    <p className="text-[11px] text-[#8d88a8]">
                      {event.venue}, {event.city} · {formatDateTime(event.event_date)}
                    </p>
                  </div>
                  <span className={`badge shrink-0 ${status.className}`}>{status.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
