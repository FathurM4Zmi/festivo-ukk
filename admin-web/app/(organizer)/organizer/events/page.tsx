"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, toInputDateTime } from "@/lib/format";
import type { Artist, EventDetail, EventItem } from "@/lib/types";
import { Alert, ConfirmDialog, EmptyState, Loading, Modal } from "@/components/ui";
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconEdit,
  IconMapPin,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@/components/icons";

type FormState = {
  title: string;
  description: string;
  venue: string;
  city: string;
  event_date: string;
  poster_url: string;
  artist_ids: number[];
};

const emptyForm: FormState = {
  title: "",
  description: "",
  venue: "",
  city: "",
  event_date: "",
  poster_url: "",
  artist_ids: [],
};

const statusStyle: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu review", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  approved: { label: "Disetujui", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Ditolak", className: "bg-rose-50 text-rose-700 ring-rose-200" },
};

export default function OrganizerEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventDetail | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: EventItem[] }>("/organizer/events");
      setEvents(res.data);
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memuat pengajuan." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    apiFetch<{ data: Artist[] }>("/artists")
      .then((res) => setArtists(res.data))
      .catch(() => {});
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) => e.title.toLowerCase().includes(q) || e.city.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q)
    );
  }, [events, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = async (event: EventItem) => {
    setFormErrors({});
    setModalOpen(true);
    try {
      const res = await apiFetch<{ data: EventDetail }>(`/organizer/events/${event.id}`);
      const detail = res.data;
      setEditing(detail);
      setForm({
        title: detail.title,
        description: detail.description || "",
        venue: detail.venue,
        city: detail.city,
        event_date: toInputDateTime(detail.event_date),
        poster_url: detail.poster_url || "",
        artist_ids: detail.artists.map((a) => a.id),
      });
    } catch (err) {
      setModalOpen(false);
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memuat detail pengajuan." });
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});

    const payload = {
      ...form,
      description: form.description || null,
      poster_url: form.poster_url || null,
      event_date: form.event_date,
    };

    try {
      if (editing) {
        await apiFetch(`/organizer/events/${editing.id}`, { method: "PUT", body: payload });
      } else {
        await apiFetch("/organizer/events", { method: "POST", body: payload });
      }
      setModalOpen(false);
      setAlert({
        type: "success",
        message: editing
          ? "Pengajuan diperbarui dan dikirim ulang ke admin."
          : "Pengajuan konser terkirim. Menunggu persetujuan admin.",
      });
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormErrors(err.errors || {});
        if (!err.errors) setAlert({ type: "error", message: err.message });
      }
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/organizer/events/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      setAlert({ type: "success", message: "Pengajuan konser berhasil dihapus." });
      load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal menghapus pengajuan." });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d98b8]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari konser, kota, venue..."
            className="input pl-10"
          />
        </div>
        <button onClick={openCreate} className="btn-primary shrink-0">
          <IconPlus className="h-4 w-4" /> Ajukan Konser
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconCalendar />}
            title="Belum ada pengajuan konser"
            description="Ajukan konser pertama Anda. Setelah disetujui admin, konser akan tampil di aplikasi mobile."
            action={
              <button onClick={openCreate} className="btn-primary">
                <IconPlus className="h-4 w-4" /> Ajukan Konser
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((event) => {
            const status = statusStyle[event.approval_status];
            const canEdit = event.approval_status !== "approved";
            return (
              <div key={event.id} className="card p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-[#e6e1f5] bg-[#f5f2ff]">
                    {event.poster_url ? (
                      <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-[#b8ac99]">
                        <IconCalendar className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#17142b]">{event.title}</p>
                      <span className={`badge ${status.className}`}>{status.label}</span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#8d88a8]">
                      <span className="inline-flex items-center gap-1">
                        <IconMapPin className="h-3 w-3" /> {event.venue}, {event.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IconCalendar className="h-3 w-3" /> {formatDateTime(event.event_date)}
                      </span>
                    </p>
                    {event.approval_status === "pending" && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-700">
                        <IconClock className="h-3 w-3" /> Sedang ditinjau admin.
                      </p>
                    )}
                    {event.approval_status === "approved" && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-700">
                        <IconCheck className="h-3 w-3" /> Sudah tampil di aplikasi mobile.
                      </p>
                    )}
                    {event.review_note && (
                      <p className="mt-2 rounded-md bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-700">
                        Catatan admin: {event.review_note}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {canEdit && (
                      <>
                        <button
                          onClick={() => openEdit(event)}
                          className="rounded-lg p-2 text-[#8d88a8] transition hover:bg-[#f5f2ff] hover:text-[#5a37e8]"
                          title="Edit pengajuan"
                        >
                          <IconEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(event)}
                          className="rounded-lg p-2 text-[#8d88a8] transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus pengajuan"
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editing ? "Edit Pengajuan Konser" : "Ajukan Konser Baru"}
        description="Pengajuan akan ditinjau admin. Konser tampil di aplikasi mobile setelah disetujui."
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="organizer-event-form" className="btn-primary" disabled={saving}>
              {saving ? "Mengirim..." : editing ? "Kirim Ulang Pengajuan" : "Kirim Pengajuan"}
            </button>
          </>
        }
      >
        <form id="organizer-event-form" onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Judul Konser</label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Tulus: Manusia Tour 2026"
            />
            {formErrors.title && <p className="mt-1 text-xs text-rose-600">{formErrors.title}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Venue</label>
              <input
                className="input"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Istora Senayan"
              />
              {formErrors.venue && <p className="mt-1 text-xs text-rose-600">{formErrors.venue}</p>}
            </div>
            <div>
              <label className="label">Kota</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Jakarta"
              />
              {formErrors.city && <p className="mt-1 text-xs text-rose-600">{formErrors.city}</p>}
            </div>
          </div>

          <div>
            <label className="label">Tanggal & Jam</label>
            <input
              type="datetime-local"
              className="input"
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
            />
            {formErrors.event_date && <p className="mt-1 text-xs text-rose-600">{formErrors.event_date}</p>}
          </div>

          <div>
            <label className="label">URL Poster</label>
            <input
              className="input"
              value={form.poster_url}
              onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
              placeholder="https://images.unsplash.com/..."
            />
            {formErrors.poster_url && <p className="mt-1 text-xs text-rose-600">{formErrors.poster_url}</p>}
          </div>

          <div>
            <label className="label">Deskripsi</label>
            <textarea
              className="input min-h-[92px] resize-y"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ceritakan konsep konser, line-up, dan informasi penting lainnya."
            />
          </div>

          <div>
            <label className="label">Line-up Artis</label>
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-[#e6e1f5] bg-[#f5f2ff] p-2">
              {artists.length === 0 && <p className="p-2 text-xs text-[#8d88a8]">Belum ada artis terdaftar.</p>}
              {artists.map((artist) => {
                const checked = form.artist_ids.includes(artist.id);
                return (
                  <label
                    key={artist.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition ${
                      checked ? "bg-[#efeaff] text-[#5a37e8]" : "text-[#5b5678] hover:bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm({
                          ...form,
                          artist_ids: checked
                            ? form.artist_ids.filter((id) => id !== artist.id)
                            : [...form.artist_ids, artist.id],
                        })
                      }
                      className="h-4 w-4 accent-[#6d4aff]"
                    />
                    <span className="flex-1">{artist.name}</span>
                    <span className="text-[11px] text-[#8d88a8]">{artist.genre}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Pengajuan"
        message={`Yakin ingin menghapus pengajuan "${deleteTarget?.title}"? Tindakan ini tidak bisa dibatalkan.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
