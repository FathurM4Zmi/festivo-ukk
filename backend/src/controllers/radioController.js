import pool from "../config/db.js";
import { asyncHandler, HttpError } from "../utils/http.js";
import { toSpotifyEmbed } from "../utils/spotify.js";

const withEmbed = (row) => ({
  ...row,
  is_active: Boolean(row.is_active),
  embed_url: toSpotifyEmbed(row.spotify_url),
});

/* ----------------------------- PUBLIK ----------------------------- */

export const listRadioPublic = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT id, title, artist, spotify_url, is_active, created_at
     FROM radio_tracks
     WHERE is_active = 1
     ORDER BY created_at ASC, id ASC`
  );

  res.json({ success: true, data: rows.map(withEmbed) });
});

/* ----------------------------- ADMIN ----------------------------- */

export const listRadioAdmin = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT id, title, artist, spotify_url, is_active, created_at, updated_at
     FROM radio_tracks
     ORDER BY is_active DESC, created_at DESC, id DESC`
  );

  res.json({ success: true, data: rows.map(withEmbed) });
});

export const createRadioTrack = asyncHandler(async (req, res) => {
  const { title, artist, spotify_url, is_active } = req.body;

  const [result] = await pool.query(
    "INSERT INTO radio_tracks (title, artist, spotify_url, is_active) VALUES (?, ?, ?, ?)",
    [title.trim(), artist.trim(), spotify_url.trim(), is_active === false ? 0 : 1]
  );

  const [rows] = await pool.query("SELECT * FROM radio_tracks WHERE id = ?", [result.insertId]);
  res.status(201).json({
    success: true,
    message: "Lagu radio berhasil ditambahkan.",
    data: withEmbed(rows[0]),
  });
});

export const updateRadioTrack = asyncHandler(async (req, res) => {
  const { title, artist, spotify_url, is_active } = req.body;

  const [check] = await pool.query("SELECT id FROM radio_tracks WHERE id = ?", [req.params.id]);
  if (!check.length) throw new HttpError(404, "Lagu radio tidak ditemukan.");

  await pool.query(
    `UPDATE radio_tracks
     SET title = ?, artist = ?, spotify_url = ?, is_active = ?
     WHERE id = ?`,
    [title.trim(), artist.trim(), spotify_url.trim(), is_active === false ? 0 : 1, req.params.id]
  );

  const [rows] = await pool.query("SELECT * FROM radio_tracks WHERE id = ?", [req.params.id]);
  res.json({
    success: true,
    message: "Lagu radio berhasil diperbarui.",
    data: withEmbed(rows[0]),
  });
});

export const setRadioActive = asyncHandler(async (req, res) => {
  const [check] = await pool.query("SELECT id FROM radio_tracks WHERE id = ?", [req.params.id]);
  if (!check.length) throw new HttpError(404, "Lagu radio tidak ditemukan.");

  await pool.query("UPDATE radio_tracks SET is_active = ? WHERE id = ?", [
    req.body.is_active ? 1 : 0,
    req.params.id,
  ]);

  const [rows] = await pool.query("SELECT * FROM radio_tracks WHERE id = ?", [req.params.id]);
  res.json({
    success: true,
    message: req.body.is_active ? "Lagu diaktifkan." : "Lagu dinonaktifkan.",
    data: withEmbed(rows[0]),
  });
});

export const deleteRadioTrack = asyncHandler(async (req, res) => {
  const [check] = await pool.query("SELECT id FROM radio_tracks WHERE id = ?", [req.params.id]);
  if (!check.length) throw new HttpError(404, "Lagu radio tidak ditemukan.");

  await pool.query("DELETE FROM radio_tracks WHERE id = ?", [req.params.id]);
  res.json({ success: true, message: "Lagu radio berhasil dihapus." });
});
