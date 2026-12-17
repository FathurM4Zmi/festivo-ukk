"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { Alert, EmptyState, Loading, Modal } from "@/components/ui";
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconMapPin,
  IconTicket,
  IconX,
} from "@/components/icons";

type Tab = "pending" | "approved" | "rejected" | "all";

const tabs: { key: Tab; label: string }[] = [
  { key: "pending", label: "Menunggu" },
  { key: "approved", label: "Disetujui" },
  { key: "rejected", label: "Ditolak" },
  { key: "all", label: "Semua" },
];

const statusBadge: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};

const statusLabel: Record<string, string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function SubmissionsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("pending");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<EventItem | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: EventItem[] }>("/events/admin/all");
      setEvents(res.data.filter((event) => event.organizer_id));
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memuat pengajuan." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      pending: events.filter((e) => e.approval_status === "pending").length,
      approved: events.filter((e) => e.approval_status === "approved").length,
      rejected: events.filter((e) => e.approval_status === "rejected").length,
      all: events.length,
    }),
    [events]
  );

  const filtered = useMemo(
    () => (tab === "all" ? events : events.filter((e) => e.approval_status === tab)),
    [events, tab]
  );

  const review = async (event: EventItem, approval_status: "approved" | "rejected", note?: string) => {
    setProcessingId(event.id);
    try {
      await apiFetch(`/events/admin/${event.id}/review`, {
        method: "PATCH",
        body: { approval_status, review_note: note || null },
      });
      setAlert({
        type: "success",
        message:
          approval_status === "approved"
            ? `"${event.title}" disetujui dan sekarang tampil di aplikasi mobile.`
            : `"${event.title}" ditolak.`,
      });
      setRejectTarget(null);
      setRejectNote("");
      await load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memproses pengajuan." });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
              tab === item.key
                ? "bg-[#efeaff] text-[#5a37e8] ring-1 ring-[#e6e1f5]"
                : "text-[#5b5678] hover:bg-[#f5f2ff]"
            }`}
          >
            {item.label}
            <span className="ml-1.5 text-[11px] text-[#9d98b8]">{counts[item.key]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconClock />}
            title={tab === "pending" ? "Tidak ada pengajuan menunggu" : "Belum ada data"}
            description="Pengajuan konser dari organizer akan muncul di sini untuk disetujui atau ditolak."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((event) => (
            <div key={event.id} className="card p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-[#e6e1f5] bg-[#f5f2ff]">
                  {event.poster_url ? (
                    <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-[#b8ac99]">
                      <IconTicket className="h-6 w-6" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/events/${event.id}`}
                      className="truncate text-sm font-semibold text-[#17142b] hover:text-[#5a37e8]"
                    >
                      {event.title}
                    </Link>
                    <span className={`badge ${statusBadge[event.approval_status]}`}>
                      {statusLabel[event.approval_status]}
                    </span>
                  </div>

                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#8d88a8]">
                    <span className="inline-flex items-center gap-1">
                      <IconMapPin className="h-3 w-3" /> {event.venue}, {event.city}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <IconCalendar className="h-3 w-3" /> {formatDateTime(event.event_date)}
                    </span>
                  </p>

                  <p className="mt-1 text-[12px] text-[#5b5678]">
                    Diajukan oleh <span className="font-medium text-[#17142b]">{event.organizer_name || "Organizer"}</span>
                    {event.created_at ? ` · ${formatDateTime(event.created_at)}` : ""}
                  </p>

                  {event.review_note && (
                    <p className="mt-2 rounded-md bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-700">
                      Catatan admin: {event.review_note}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link href={`/admin/events/${event.id}`} className="btn-ghost text-[12px]">
                    <IconTicket className="h-3.5 w-3.5" /> Kelola
                  </Link>
                  {event.approval_status !== "approved" && (
                    <button
                      onClick={() => review(event, "approved")}
                      disabled={processingId === event.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <IconCheck className="h-3.5 w-3.5" />
                      {processingId === event.id ? "Memproses..." : "Setujui"}
                    </button>
                  )}
                  {event.approval_status !== "rejected" && (
                    <button
                      onClick={() => {
                        setRejectTarget(event);
                        setRejectNote("");
                      }}
                      disabled={processingId === event.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      <IconX className="h-3.5 w-3.5" /> Tolak
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Tolak Pengajuan Konser"
        description={rejectTarget ? `"${rejectTarget.title}" tidak akan tampil di aplikasi mobile.` : undefined}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setRejectTarget(null)} disabled={!!processingId}>
              Batal
            </button>
            <button
              className="btn-danger"
              disabled={!!processingId}
              onClick={() => rejectTarget && review(rejectTarget, "rejected", rejectNote)}
            >
              {processingId ? "Memproses..." : "Tolak Pengajuan"}
            </button>
          </>
        }
      >
        <label className="label">Catatan untuk organizer (opsional)</label>
        <textarea
          className="input min-h-[90px] resize-y"
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
          placeholder="Contoh: Tanggal bentrok dengan agenda venue. Silakan ajukan tanggal lain."
        />
      </Modal>
    </div>
  );
}
