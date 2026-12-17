"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import type { RadioTrack } from "@/lib/types";
import { Alert, ConfirmDialog, EmptyState, Loading, Modal } from "@/components/ui";
import {
  IconEdit,
  IconPlus,
  IconPower,
  IconRadio,
  IconSearch,
  IconTrash,
} from "@/components/icons";

type FormState = {
  title: string;
  artist: string;
  spotify_url: string;
  is_active: boolean;
};

const emptyForm: FormState = {
  title: "",
  artist: "NOAH",
  spotify_url: "",
  is_active: true,
};

export default function RadioPage() {
  const [tracks, setTracks] = useState<RadioTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RadioTrack | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RadioTrack | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: RadioTrack[] }>("/radio/admin");
      setTracks(res.data);
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof ApiError ? err.message : "Gagal memuat playlist radio.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (track) =>
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.spotify_url.toLowerCase().includes(q)
    );
  }, [tracks, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (track: RadioTrack) => {
    setEditing(track);
    setForm({
      title: track.title,
      artist: track.artist,
      spotify_url: track.spotify_url,
      is_active: track.is_active,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormErrors({});

    try {
      if (editing) {
        await apiFetch(`/radio/admin/${editing.id}`, { method: "PUT", body: form });
      } else {
        await apiFetch("/radio/admin", { method: "POST", body: form });
      }
      setModalOpen(false);
      setAlert({
        type: "success",
        message: editing ? "Playlist radio diperbarui." : "Playlist radio ditambahkan.",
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

  const toggleActive = async (track: RadioTrack) => {
    setTogglingId(track.id);
    try {
      await apiFetch(`/radio/admin/${track.id}/active`, {
        method: "PATCH",
        body: { is_active: !track.is_active },
      });
      setTracks((current) =>
        current.map((item) =>
          item.id === track.id ? { ...item, is_active: !item.is_active } : item
        )
      );
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof ApiError ? err.message : "Gagal mengubah status radio.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/radio/admin/${deleteTarget.id}`, { method: "DELETE" });
      setAlert({ type: "success", message: "Playlist radio dihapus." });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof ApiError ? err.message : "Gagal menghapus playlist.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = tracks.filter((track) => track.is_active).length;

  return (
    <div className="space-y-5">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#efeaff] text-[#6d4aff]">
              <IconRadio className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#17142b]">Festivo Radio</h2>
              <p className="mt-0.5 max-w-xl text-[13px] leading-relaxed text-[#5b5678]">
                Kelola playlist Spotify yang tampil di landing page dan aplikasi mobile.
                Tempel link lagu, album, playlist, atau artis Spotify — sistem otomatis
                mengubahnya ke format embed.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">
              {activeCount} aktif
            </span>
            <button onClick={openCreate} className="btn-primary shrink-0">
              <IconPlus className="h-4 w-4" /> Tambah Playlist
            </button>
          </div>
        </div>
      </div>

      <div className="relative w-full sm:max-w-xs">
        <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a7596]" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari judul, artis, atau link..."
          className="input pl-10"
        />
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconRadio />}
            title="Belum ada playlist radio"
            description="Tambahkan link Spotify NOAH atau artis lain agar tampil di landing page dan mobile."
            action={
              <button onClick={openCreate} className="btn-primary">
                <IconPlus className="h-4 w-4" /> Tambah Playlist
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((track) => (
            <div key={track.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-[#17142b]">{track.title}</h3>
                    <span
                      className={`badge ${
                        track.is_active
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-[#f4f1ff] text-[#7a7596] ring-[#e6e1f5]"
                      }`}
                    >
                      {track.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-medium text-[#6d4aff]">{track.artist}</p>
                  <a
                    href={track.spotify_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 block truncate text-[11px] text-[#8d88a8] hover:text-[#6d4aff]"
                  >
                    {track.spotify_url}
                  </a>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleActive(track)}
                    disabled={togglingId === track.id}
                    title={track.is_active ? "Nonaktifkan" : "Aktifkan"}
                    className={`rounded-lg p-2 transition ${
                      track.is_active
                        ? "text-emerald-600 hover:bg-emerald-50"
                        : "text-[#8d88a8] hover:bg-[#f5f2ff] hover:text-[#6d4aff]"
                    } disabled:opacity-50`}
                  >
                    <IconPower className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openEdit(track)}
                    title="Edit"
                    className="rounded-lg p-2 text-[#8d88a8] transition hover:bg-[#f5f2ff] hover:text-[#6d4aff]"
                  >
                    <IconEdit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(track)}
                    title="Hapus"
                    className="rounded-lg p-2 text-[#8d88a8] transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <IconTrash className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {track.embed_url ? (
                <div className="border-t border-[#e6e1f5] bg-[#f4f2fc] p-3">
                  <iframe
                    src={track.embed_url}
                    title={`Pratinjau ${track.title}`}
                    width="100%"
                    height="152"
                    loading="lazy"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    className="rounded-xl border border-[#e6e1f5]"
                  />
                </div>
              ) : (
                <p className="border-t border-[#e6e1f5] px-5 py-3 text-[11px] text-rose-600">
                  Link Spotify tidak dapat di-embed. Periksa kembali URL-nya.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Playlist Radio" : "Tambah Playlist Radio"}
        description="Link Spotify akan otomatis diubah ke format embed."
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </button>
            <button type="submit" form="radio-form" className="btn-primary" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </>
        }
      >
        <form id="radio-form" onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Judul Lagu / Playlist</label>
            <input
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Contoh: NOAH — Top Tracks"
            />
            {formErrors.title && <p className="mt-1 text-xs text-rose-600">{formErrors.title}</p>}
          </div>

          <div>
            <label className="label">Nama Artis</label>
            <input
              className="input"
              value={form.artist}
              onChange={(event) => setForm({ ...form, artist: event.target.value })}
              placeholder="Contoh: NOAH"
            />
            {formErrors.artist && <p className="mt-1 text-xs text-rose-600">{formErrors.artist}</p>}
          </div>

          <div>
            <label className="label">Link Spotify</label>
            <input
              className="input"
              value={form.spotify_url}
              onChange={(event) => setForm({ ...form, spotify_url: event.target.value })}
              placeholder="https://open.spotify.com/album/..."
            />
            <p className="mt-1 text-[11px] text-[#8d88a8]">
              Bisa link track, album, playlist, atau artis Spotify.
            </p>
            {formErrors.spotify_url && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.spotify_url}</p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e6e1f5] bg-[#f4f2fc] px-3.5 py-3">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
              className="size-4 accent-[#6d4aff]"
            />
            <span className="text-[13px] font-medium text-[#17142b]">
              Aktifkan di landing page & mobile
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Playlist Radio"
        message={`Hapus "${deleteTarget?.title}" dari Festivo Radio?`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
