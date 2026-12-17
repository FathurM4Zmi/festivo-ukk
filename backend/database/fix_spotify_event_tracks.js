import "dotenv/config";
import mysql from "mysql2/promise";
import { isValidSpotifyUrl, resolveSpotifyAudio } from "../src/utils/spotify.js";

const {
  DB_HOST = "127.0.0.1",
  DB_PORT = "3306",
  DB_USER = "root",
  DB_PASSWORD = "",
  DB_NAME = "konser_tiket",
} = process.env;

async function main() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  const [rows] = await conn.query(
    `SELECT id, title, audio_url
     FROM event_tracks
     WHERE audio_url LIKE '%spotify%'
     ORDER BY id ASC`
  );

  if (!rows.length) {
    console.log("Tidak ada musik konser yang memakai link Spotify.");
    await conn.end();
    return;
  }

  let fixed = 0;
  for (const row of rows) {
    if (!isValidSpotifyUrl(row.audio_url)) {
      console.log(`- #${row.id} ${row.title}: link tidak dikenali, dilewati.`);
      continue;
    }
    try {
      const resolved = await resolveSpotifyAudio(row.audio_url);
      const first = resolved?.tracks?.[0];
      if (!first) throw new Error("preview tidak ditemukan");
      await conn.query("UPDATE event_tracks SET audio_url = ? WHERE id = ?", [first.audio_url, row.id]);
      fixed += 1;
      console.log(`- #${row.id} ${row.title}: diubah ke preview audio Spotify.`);
    } catch (err) {
      console.log(`- #${row.id} ${row.title}: gagal (${err.message}).`);
    }
  }

  console.log(`\nSelesai. ${fixed} lagu diperbaiki.`);
  await conn.end();
}

main().catch((err) => {
  console.error("\nGagal memperbaiki link Spotify:", err.message);
  process.exit(1);
});
