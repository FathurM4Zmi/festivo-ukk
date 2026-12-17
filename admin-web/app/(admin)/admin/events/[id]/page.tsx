"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch, assetUrl, ApiError } from "@/lib/api";
import { formatDateTime, percent, rupiah } from "@/lib/format";
import type { EventDetail, EventTrack, TicketCategory } from "@/lib/types";
import { Alert, ConfirmDialog, EmptyState, Loading, Modal, Progress } from "@/components/ui";
import {
  IconArrowLeft,
  IconCalendar,
  IconEdit,
  IconMapPin,
  IconPlus,
  IconPower,
  IconRadio,
  IconTicket,
  IconTrash,
} from "@/components/icons";

type CategoryForm = { name: string; price: string; quota: string; description: string };

const emptyCategory: CategoryForm = { name: "", price: "", quota: "", description: "" };

type MusicForm = { title: string; audio_url: string; sort_order: string; is_active: boolean };

const emptyMusic: MusicForm = { title: "", audio_url: "", sort_order: "0", is_active: true };

const isSpotifyLink = (value: string) => /^(spotify:|https?:\/\/(open\.)?spotify\.com\/)/i.test(value.trim());

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TicketCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyCategory);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TicketCategory | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [salesConfirm, setSalesConfirm] = useState(false);

  // Musik konser
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [editingMusic, setEditingMusic] = useState<EventTrack | null>(null);
  const [musicForm, setMusicForm] = useState<MusicForm>(emptyMusic);
  const [musicErrors, setMusicErrors] = useState<Record<string, string>>({});
  const [savingMusic, setSavingMusic] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [musicDeleteTarget, setMusicDeleteTarget] = useState<EventTrack | null>(null);
  const [deletingMusic, setDeletingMusic] = useState(false);
  const [togglingMusicId, setTogglingMusicId] = useState<number | null>(null);
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [resolvingSpotify, setResolvingSpotify] = useState(false);
  const [spotifyResult, setSpotifyResult] = useState<{
    name: string;
    tracks: { title: string; artist: string; audio_url: string }[];
  } | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ data: EventDetail }>(`/events/admin/${id}`);
      setEvent(res.data);
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal memuat konser." });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyCategory);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (category: TicketCategory) => {
    setEditing(category);
    setForm({
      name: category.name,
      price: String(category.price),
      quota: String(category.quota),
      description: category.description || "",
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});

    const payload = {
      name: form.name,
      price: Number(form.price),
      quota: Number(form.quota),
      description: form.description || null,
    };

    try {
      if (editing) {
        await apiFetch(`/events/categories/${editing.id}`, { method: "PUT", body: payload });
      } else {
        await apiFetch(`/events/${id}/categories`, { method: "POST", body: payload });
      }
      setModalOpen(false);
      setAlert({ type: "success", message: editing ? "Kelas tiket diperbarui." : "Kelas tiket ditambahkan." });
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
      await apiFetch(`/events/categories/${deleteTarget.id}`, { method: "DELETE" });
      setAlert({ type: "success", message: "Kelas tiket dihapus." });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal menghapus kelas tiket." });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const toggleSales = async () => {
    if (!event) return;
    const next = event.sales_status === "open" ? "closed" : "open";
    try {
      await apiFetch(`/events/admin/${event.id}/sales-status`, {
        method: "PATCH",
        body: { sales_status: next },
      });
      setAlert({
        type: "success",
        message: next === "closed" ? "Penjualan tiket ditutup." : "Penjualan tiket dibuka kembali.",
      });
      setSalesConfirm(false);
      load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal mengubah status." });
    }
  };

  const openCreateMusic = () => {
    setEditingMusic(null);
    setMusicForm({ ...emptyMusic, sort_order: String((event?.tracks?.length || 0) + 1) });
    setMusicErrors({});
    setSpotifyUrl("");
    setSpotifyResult(null);
    setMusicModalOpen(true);
  };

  const openEditMusic = (track: EventTrack) => {
    setEditingMusic(track);
    setMusicForm({
      title: track.title,
      audio_url: track.audio_url,
      sort_order: String(track.sort_order),
      is_active: track.is_active,
    });
    setMusicErrors({});
    setSpotifyUrl("");
    setSpotifyResult(null);
    setMusicModalOpen(true);
  };

  const submitMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSavingMusic(true);
    setMusicErrors({});

    const payload = {
      title: musicForm.title,
      audio_url: musicForm.audio_url,
      sort_order: Number(musicForm.sort_order) || 0,
      is_active: musicForm.is_active,
    };

    try {
      if (editingMusic) {
        await apiFetch(`/events/admin/tracks/${editingMusic.id}`, { method: "PUT", body: payload });
      } else {
        await apiFetch(`/events/admin/${id}/tracks`, { method: "POST", body: payload });
      }
      setMusicModalOpen(false);
      setAlert({ type: "success", message: editingMusic ? "Musik konser diperbarui." : "Musik konser ditambahkan." });
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setMusicErrors(err.errors || {});
        if (!err.errors) setAlert({ type: "error", message: err.message });
      }
    } finally {
      setSavingMusic(false);
    }
  };

  const resolveSpotifyLink = async () => {
    const url = spotifyUrl.trim();
    if (!url) {
      setAlert({ type: "error", message: "Tempel link Spotify terlebih dahulu." });
      return;
    }
    setResolvingSpotify(true);
    setSpotifyResult(null);
    try {
      const res = await apiFetch<{
        data: { name: string; tracks: { title: string; artist: string; audio_url: string }[] };
      }>("/events/admin/tracks/resolve", { method: "POST", body: { url } });
      setSpotifyResult(res.data);
      if (res.data.tracks.length === 1) {
        const track = res.data.tracks[0];
        setMusicForm((current) => ({
          ...current,
          title: current.title || track.title,
          audio_url: track.audio_url,
        }));
        setAlert({ type: "success", message: "Preview audio Spotify berhasil diambil." });
      } else {
        setAlert({
          type: "success",
          message: `${res.data.tracks.length} lagu ditemukan. Pilih lagu yang ingin dipakai.`,
        });
      }
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal mengambil audio Spotify." });
    } finally {
      setResolvingSpotify(false);
    }
  };

  const applySpotifyTrack = (track: { title: string; artist: string; audio_url: string }) => {
    setMusicForm((current) => ({ ...current, title: track.title, audio_url: track.audio_url }));
    setSpotifyResult(null);
    setSpotifyUrl("");
    setAlert({ type: "success", message: `Lagu "${track.title}" dipilih. Klik Simpan.` });
  };

  const uploadAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const formData = new FormData();
      formData.append("audio", file);
      const res = await apiFetch<{ data: { url: string } }>("/events/admin/tracks/upload", {
        method: "POST",
        body: formData,
      });
      setMusicForm((current) => ({
        ...current,
        audio_url: res.data.url,
        title: current.title || file.name.replace(/\.[^.]+$/, ""),
      }));
      setAlert({ type: "success", message: "File audio berhasil diunggah." });
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal mengunggah audio." });
    } finally {
      setUploadingAudio(false);
      if (audioInputRef.current) audioInputRef.current.value = "";
    }
  };

  const toggleMusicActive = async (track: EventTrack) => {
    setTogglingMusicId(track.id);
    try {
      await apiFetch(`/events/admin/tracks/${track.id}`, {
        method: "PUT",
        body: {
          title: track.title,
          audio_url: track.audio_url,
          sort_order: track.sort_order,
          is_active: !track.is_active,
        },
      });
      setAlert({
        type: "success",
        message: track.is_active ? "Musik dinonaktifkan dari mobile." : "Musik diaktifkan di mobile.",
      });
      load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal mengubah status musik." });
    } finally {
      setTogglingMusicId(null);
    }
  };

  const confirmDeleteMusic = async () => {
    if (!musicDeleteTarget) return;
    setDeletingMusic(true);
    try {
      await apiFetch(`/events/admin/tracks/${musicDeleteTarget.id}`, { method: "DELETE" });
      setMusicDeleteTarget(null);
      setAlert({ type: "success", message: "Musik konser dihapus." });
      load();
    } catch (err) {
      setAlert({ type: "error", message: err instanceof ApiError ? err.message : "Gagal menghapus musik." });
      setMusicDeleteTarget(null);
    } finally {
      setDeletingMusic(false);
    }
  };

  if (loading) return <Loading />;
  if (!event) return <Alert type="error" message={alert?.message || "Konser tidak ditemukan."} />;

  const totalQuota = event.categories.reduce((sum, c) => sum + c.quota, 0);
  const totalSold = event.categories.reduce((sum, c) => sum + c.sold, 0);
  const revenue = event.categories.reduce((sum, c) => sum + c.sold * Number(c.price), 0);

  return (
    <div className="space-y-5">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <Link href="/admin/events" className="inline-flex items-center gap-2 text-xs font-semibold text-[#7a7596] hover:text-[#17142b]">
        <IconArrowLeft className="h-4 w-4" /> Kembali ke daftar konser
      </Link>

      {/* Banner */}
      <div className="relative overflow-hidden rounded-xl border border-[#e6e1f5]">
        <div className="absolute inset-0">
          {event.poster_url ? (
            <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-[#6d4aff]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#17142b] via-[#17142b]/85 to-[#17142b]/30" />
        </div>

        <div className="relative flex flex-col gap-5 p-6 pt-28 sm:p-8 sm:pt-32">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`badge ${
                event.status === "published"
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-[#f4f1ff] text-[#5b5678] ring-[#e6e1f5]"
              }`}
            >
              {event.status === "published" ? "Publik" : "Draft"}
            </span>
            <span
              className={`badge ${
                event.sales_status === "open"
                  ? "bg-[#efeaff] text-[#5a37e8] ring-[#d9d0ff]"
                  : "bg-rose-50 text-rose-600 ring-rose-200"
              }`}
            >
              Penjualan {event.sales_status === "open" ? "dibuka" : "ditutup"}
            </span>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">{event.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#b8b3cf]">
                <span className="inline-flex items-center gap-1.5">
                  <IconCalendar className="h-3.5 w-3.5" /> {formatDateTime(event.event_date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IconMapPin className="h-3.5 w-3.5" /> {event.venue}, {event.city}
                </span>
              </div>
            </div>
            <button
              onClick={() => setSalesConfirm(true)}
              className={event.sales_status === "open" ? "btn-danger" : "btn-primary"}
            >
              {event.sales_status === "open" ? "Tutup Penjualan" : "Buka Penjualan"}
            </button>
          </div>

          {event.artists.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {event.artists.map((artist) => (
                <span
                  key={artist.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e1f5] bg-[#f4f1ff] px-3 py-1 text-[11px] text-[#5b5678]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b8b3cf]" /> {artist.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Kuota", value: totalQuota.toLocaleString("id-ID"), suffix: "tiket" },
          { label: "Tiket Terjual", value: totalSold.toLocaleString("id-ID"), suffix: `${percent(totalSold, totalQuota)}%` },
          { label: "Sisa Kuota", value: (totalQuota - totalSold).toLocaleString("id-ID"), suffix: "tiket" },
          { label: "Estimasi Pendapatan", value: rupiah(revenue), suffix: "dari tiket terjual" },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-xs text-[#7a7596]">{item.label}</p>
            <p className="mt-2 text-xl font-semibold text-[#17142b]">{item.value}</p>
            <p className="mt-0.5 text-[11px] text-[#7a7596]">{item.suffix}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#17142b]">Kelas Tiket</h3>
              <p className="text-[11px] text-[#7a7596]">Kelola harga dan kuota tiap kelas</p>
            </div>
            <button onClick={openCreate} className="btn-primary">
              <IconPlus className="h-4 w-4" /> Tambah Kelas
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {event.categories.length === 0 && (
              <EmptyState
                icon={<IconTicket />}
                title="Belum ada kelas tiket"
                description="Tambahkan minimal satu kelas agar pelanggan dapat memesan."
              />
            )}
            {event.categories.map((category) => {
              const pct = percent(category.sold, category.quota);
              return (
                <div key={category.id} className="rounded-xl border border-[#e6e1f5] bg-[#faf9ff] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#17142b]">{category.name}</p>
                        <span className="badge bg-[#efeaff] text-[#6d4aff] ring-[#d9d0ff]">
                          {rupiah(category.price)}
                        </span>
                      </div>
                      {category.description && (
                        <p className="mt-1 text-[11px] text-[#7a7596]">{category.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(category)}
                        className="rounded-lg p-2 text-[#7a7596] transition hover:bg-[#f4f1ff] hover:text-[#6d4aff]"
                        title="Edit"
                      >
                        <IconEdit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(category)}
                        className="rounded-lg p-2 text-[#7a7596] transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-[#7a7596]">
                      <span>
                        Terjual {category.sold} dari {category.quota} tiket
                      </span>
                      <span className={pct >= 90 ? "font-semibold text-rose-600" : "text-[#5b5678]"}>
                        sisa {category.quota - category.sold}
                      </span>
                    </div>
                    <Progress value={pct} className="mt-2" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-[#17142b]">Deskripsi Konser</h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#7a7596]">
              {event.description || "Belum ada deskripsi."}
            </p>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-[#17142b]">Informasi</h3>
            <dl className="mt-3 space-y-3 text-sm">
              {[
                ["Venue", event.venue],
                ["Kota", event.city],
                ["Tanggal", formatDateTime(event.event_date)],
                ["Status", event.status === "published" ? "Publik" : "Draft"],
                ["Penjualan", event.sales_status === "open" ? "Dibuka" : "Ditutup"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4">
                  <dt className="text-xs text-[#7a7596]">{label}</dt>
                  <dd className="text-right text-xs font-medium text-[#2a2545]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Musik konser */}
      <div className="card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17142b]">
              <IconRadio className="h-4 w-4 text-[#6d4aff]" /> Musik Konser
            </h3>
            <p className="text-[11px] text-[#7a7596]">
              Lagu ini tampil di tab Musik pada halaman detail konser di aplikasi mobile.
            </p>
          </div>
          <button onClick={openCreateMusic} className="btn-primary shrink-0">
            <IconPlus className="h-4 w-4" /> Tambah Musik
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {!event.tracks?.length && (
            <EmptyState
              icon={<IconRadio />}
              title="Belum ada musik"
              description="Tambahkan lagu agar pelanggan bisa memutar musik di halaman konser ini."
            />
          )}

          {(event.tracks || []).map((track) => (
            <div
              key={track.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e6e1f5] bg-[#faf9ff] p-3"
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  track.is_active ? "bg-blue-100 text-[#6d4aff]" : "bg-[#e6e1f5] text-[#7a7596]"
                }`}
              >
                <IconRadio className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#17142b]">{track.title}</p>
                <p className="truncate text-[11px] text-[#7a7596]">{track.audio_url}</p>
                <audio controls preload="none" src={assetUrl(track.audio_url) || undefined} className="mt-1.5 h-8 w-full max-w-sm" />
              </div>

              <span
                className={`badge ${
                  track.is_active
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-[#f4f1ff] text-[#7a7596] ring-[#e6e1f5]"
                }`}
              >
                {track.is_active ? "Aktif" : "Nonaktif"}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleMusicActive(track)}
                  disabled={togglingMusicId === track.id}
                  className="rounded-lg p-2 text-[#7a7596] transition hover:bg-[#f4f1ff] hover:text-emerald-600 disabled:opacity-50"
                  title={track.is_active ? "Nonaktifkan" : "Aktifkan"}
                >
                  <IconPower className="h-4 w-4" />
                </button>
                <button
                  onClick={() => openEditMusic(track)}
                  className="rounded-lg p-2 text-[#7a7596] transition hover:bg-[#f4f1ff] hover:text-[#6d4aff]"
                  title="Edit"
                >
                  <IconEdit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setMusicDeleteTarget(track)}
                  className="rounded-lg p-2 text-[#7a7596] transition hover:bg-rose-50 hover:text-rose-600"
                  title="Hapus"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal kelas tiket */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Kelas ${editing.name}` : "Tambah Kelas Tiket"}
        description="Kuota tidak dapat dikurangi di bawah jumlah tiket yang sudah terjual."
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="category-form" className="btn-primary" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Nama Kelas</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VIP / Festival / Tribune"
            />
            {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Harga (Rp)</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="850000"
              />
              {formErrors.price && <p className="mt-1 text-xs text-rose-600">{formErrors.price}</p>}
            </div>
            <div>
              <label className="label">Kuota Tiket</label>
              <input
                type="number"
                min={1}
                className="input"
                value={form.quota}
                onChange={(e) => setForm({ ...form, quota: e.target.value })}
                placeholder="500"
              />
              {formErrors.quota && <p className="mt-1 text-xs text-rose-600">{formErrors.quota}</p>}
            </div>
          </div>

          <div>
            <label className="label">Keterangan (opsional)</label>
            <input
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Contoh: Berdiri di area festival"
            />
            {formErrors.description && <p className="mt-1 text-xs text-rose-600">{formErrors.description}</p>}
          </div>

          {editing && (
            <p className="rounded-lg border border-[#e6e1f5] bg-[#faf9ff] px-3 py-2 text-[11px] text-[#7a7596]">
              Tiket terjual saat ini: <span className="font-semibold text-[#17142b]">{editing.sold}</span>. Kuota minimal{" "}
              {editing.sold}.
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Kelas Tiket"
        message={`Hapus kelas "${deleteTarget?.name}"? Kelas yang sudah memiliki pesanan tidak dapat dihapus.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Modal musik konser */}
      <Modal
        open={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        title={editingMusic ? "Edit Musik Konser" : "Tambah Musik Konser"}
        description="Unggah file audio atau tempel URL audio. Lagu aktif akan tampil di aplikasi mobile."
        footer={
          <>
            <button className="btn-ghost" onClick={() => setMusicModalOpen(false)} disabled={savingMusic}>
              Batal
            </button>
            <button type="submit" form="music-form" className="btn-primary" disabled={savingMusic}>
              {savingMusic ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <form id="music-form" onSubmit={submitMusic} className="space-y-4">
          <div>
            <label className="label">Judul Lagu</label>
            <input
              className="input"
              value={musicForm.title}
              onChange={(e) => setMusicForm({ ...musicForm, title: e.target.value })}
              placeholder="Contoh: Hati-Hati di Jalan"
            />
            {musicErrors.title && <p className="mt-1 text-xs text-rose-600">{musicErrors.title}</p>}
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
            <label className="label">Ambil dari Spotify</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="input"
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="https://open.spotify.com/track/..."
              />
              <button
                type="button"
                className="btn-ghost shrink-0"
                onClick={resolveSpotifyLink}
                disabled={resolvingSpotify}
              >
                {resolvingSpotify ? "Mengambil..." : "Ambil Audio"}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[#7a7596]">
              Link track/album/playlist Spotify akan diubah menjadi preview audio 30 detik yang bisa diputar di mobile.
            </p>

            {spotifyResult && (
              <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-emerald-200 bg-white p-1">
                {spotifyResult.tracks.map((track, index) => (
                  <button
                    key={`${track.audio_url}-${index}`}
                    type="button"
                    onClick={() => applySpotifyTrack(track)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition hover:bg-emerald-50"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium text-[#2a2545]">{track.title}</span>
                      {track.artist && <span className="text-[#9d98b8]"> · {track.artist}</span>}
                    </span>
                    <span className="shrink-0 font-semibold text-emerald-600">Gunakan</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label">File / URL Audio</label>
            <input
              className="input"
              value={musicForm.audio_url}
              onChange={(e) => setMusicForm({ ...musicForm, audio_url: e.target.value })}
              placeholder="https://... atau unggah file di bawah"
            />
            {musicErrors.audio_url && <p className="mt-1 text-xs text-rose-600">{musicErrors.audio_url}</p>}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/webm"
                onChange={uploadAudioFile}
                className="hidden"
              />
              <button
                type="button"
                className="btn-ghost"
                onClick={() => audioInputRef.current?.click()}
                disabled={uploadingAudio}
              >
                {uploadingAudio ? "Mengunggah..." : "Unggah File Audio"}
              </button>
              <span className="text-[11px] text-[#7a7596]">MP3/M4A/AAC/OGG/WAV, maks. 15 MB.</span>
            </div>

            <p className="mt-1 text-[11px] text-[#7a7596]">
              Bisa juga tempel link Spotify di kolom ini — saat disimpan otomatis diubah ke preview audio.
            </p>

            {musicForm.audio_url && !isSpotifyLink(musicForm.audio_url) && (
              <audio
                controls
                src={assetUrl(musicForm.audio_url) || undefined}
                className="mt-3 h-10 w-full"
              />
            )}

            {musicForm.audio_url && isSpotifyLink(musicForm.audio_url) && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                Link Spotify akan otomatis diubah menjadi preview audio saat disimpan.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Urutan</label>
              <input
                type="number"
                min={0}
                className="input"
                value={musicForm.sort_order}
                onChange={(e) => setMusicForm({ ...musicForm, sort_order: e.target.value })}
              />
              {musicErrors.sort_order && <p className="mt-1 text-xs text-rose-600">{musicErrors.sort_order}</p>}
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm text-[#3a3458]">
              <input
                type="checkbox"
                checked={musicForm.is_active}
                onChange={(e) => setMusicForm({ ...musicForm, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#6d4aff]"
              />
              Tampilkan di mobile
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!musicDeleteTarget}
        title="Hapus Musik Konser"
        message={`Hapus lagu "${musicDeleteTarget?.title}" dari konser ini?`}
        loading={deletingMusic}
        onConfirm={confirmDeleteMusic}
        onClose={() => setMusicDeleteTarget(null)}
      />

      <Modal
        open={salesConfirm}
        onClose={() => setSalesConfirm(false)}
        title={event.sales_status === "open" ? "Tutup Penjualan Tiket" : "Buka Penjualan Tiket"}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setSalesConfirm(false)}>
              Batal
            </button>
            <button className={event.sales_status === "open" ? "btn-danger" : "btn-primary"} onClick={toggleSales}>
              {event.sales_status === "open" ? "Ya, Tutup" : "Ya, Buka"}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#5b5678]">
          {event.sales_status === "open"
            ? "Pelanggan tidak akan bisa memesan tiket baru setelah penjualan ditutup. Pesanan yang sudah masuk tetap dapat diverifikasi."
            : "Penjualan akan dibuka kembali dan pelanggan dapat memesan tiket untuk konser ini."}
        </p>
      </Modal>
    </div>
  );
}
