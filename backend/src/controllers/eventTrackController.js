import pool from "../config/db.js";
import { asyncHandler, HttpError } from "../utils/http.js";
import { isValidSpotifyUrl, resolveSpotifyAudio } from "../utils/spotify.js";

const mapTrack = (row) => ({
  ...row,
  ...(row.is_active === undefined ? {} : { is_active: Boolean(row.is_active) }),
});

/** Link Spotify bukan file audio — ubah dulu ke URL preview 30 detik. */
const resolveAudioInput = async (audioUrl) => {
  if (!isValidSpotifyUrl(audioUrl)) return audioUrl;
  try {
    const resolved = await resolveSpotifyAudio(audioUrl);
    const first = resolved?.tracks?.[0];
    if (!first) throw new Error("Preview audio tidak ditemukan.");
    return first.audio_url;
  } catch (err) {
    throw new HttpError(422, `Gagal mengambil audio dari Spotify: ${err.message}`);
  }
};

/* ----------------------------- PUBLIK (mobile) ----------------------------- */

export const listEventTracksPublic = asyncHandler(async (req, res) => {
  const [event] = await pool.query(
    "SELECT id FROM events WHERE id = ? AND status = 'published'",
    [req.params.id]
  );
  if (!event.length) throw new HttpError(404, "Konser tidak ditemukan.");

  const [rows] = await pool.query(
    `SELECT id, event_id, title, audio_url, sort_order
     FROM event_tracks
     WHERE event_id = ? AND is_active = 1
     ORDER BY sort_order ASC, id ASC`,
    [req.params.id]
  );

  res.json({ success: true, data: rows.map(mapTrack) });
});

/* ----------------------------- ADMIN ----------------------------- */

export const listEventTracksAdmin = asyncHandler(async (req, res) => {
  const [event] = await pool.query("SELECT id FROM events WHERE id = ?", [req.params.id]);
  if (!event.length) throw new HttpError(404, "Konser tidak ditemukan.");

  const [rows] = await pool.query(
    `SELECT id, event_id, title, audio_url, sort_order, is_active, created_at, updated_at
     FROM event_tracks
     WHERE event_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [req.params.id]
  );

  res.json({ success: true, data: rows.map(mapTrack) });
});

/** Ambil preview audio dari link Spotify (track/album/playlist/artist). */
export const resolveEventTrackAudio = asyncHandler(async (req, res) => {
  const url = String(req.body?.url || "").trim();
  if (!url) throw new HttpError(422, "Tempel link Spotify terlebih dahulu.");
  if (!isValidSpotifyUrl(url)) throw new HttpError(422, "Link Spotify tidak valid.");

  try {
    const resolved = await resolveSpotifyAudio(url);
    res.json({ success: true, data: resolved });
  } catch (err) {
    throw new HttpError(422, err.message);
  }
});

export const createEventTrack = asyncHandler(async (req, res) => {
  const { title, audio_url, sort_order, is_active } = req.body;

  const [event] = await pool.query("SELECT id FROM events WHERE id = ?", [req.params.id]);
  if (!event.length) throw new HttpError(404, "Konser tidak ditemukan.");

  const finalAudioUrl = await resolveAudioInput(audio_url.trim());

  const [result] = await pool.query(
    `INSERT INTO event_tracks (event_id, title, audio_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [
      req.params.id,
      title.trim(),
      finalAudioUrl,
      Number(sort_order) || 0,
      is_active === false ? 0 : 1,
    ]
  );

  const [rows] = await pool.query("SELECT * FROM event_tracks WHERE id = ?", [result.insertId]);
  res.status(201).json({
    success: true,
    message: "Musik konser berhasil ditambahkan.",
    data: mapTrack(rows[0]),
  });
});

export const updateEventTrack = asyncHandler(async (req, res) => {
  const { title, audio_url, sort_order, is_active } = req.body;

  const [check] = await pool.query("SELECT id FROM event_tracks WHERE id = ?", [req.params.trackId]);
  if (!check.length) throw new HttpError(404, "Musik konser tidak ditemukan.");

  const finalAudioUrl = await resolveAudioInput(audio_url.trim());

  await pool.query(
    `UPDATE event_tracks
     SET title = ?, audio_url = ?, sort_order = ?, is_active = ?
     WHERE id = ?`,
    [
      title.trim(),
      finalAudioUrl,
      Number(sort_order) || 0,
      is_active === false ? 0 : 1,
      req.params.trackId,
    ]
  );

  const [rows] = await pool.query("SELECT * FROM event_tracks WHERE id = ?", [req.params.trackId]);
  res.json({
    success: true,
    message: "Musik konser berhasil diperbarui.",
    data: mapTrack(rows[0]),
  });
});

export const deleteEventTrack = asyncHandler(async (req, res) => {
  const [check] = await pool.query("SELECT id FROM event_tracks WHERE id = ?", [req.params.trackId]);
  if (!check.length) throw new HttpError(404, "Musik konser tidak ditemukan.");

  await pool.query("DELETE FROM event_tracks WHERE id = ?", [req.params.trackId]);
  res.json({ success: true, message: "Musik konser berhasil dihapus." });
});

/** Unggah file audio lalu kembalikan URL relatif untuk disimpan di event_tracks. */
export const uploadEventAudio = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(422, "Pilih file audio yang ingin diunggah.");
  res.status(201).json({
    success: true,
    message: "File audio berhasil diunggah.",
    data: { url: `/uploads/audio/${req.file.filename}` },
  });
});
