import "dotenv/config";
import mysql from "mysql2/promise";

/**
 * Migrasi ringan: menambah tabel radio_tracks tanpa menghapus data lain.
 * Jalankan: npm --prefix backend run db:radio
 */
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

  await conn.query(`
    CREATE TABLE IF NOT EXISTS radio_tracks (
      id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      title         VARCHAR(150)    NOT NULL,
      artist        VARCHAR(150)    NOT NULL,
      spotify_url   VARCHAR(500)    NOT NULL,
      is_active     TINYINT(1)      NOT NULL DEFAULT 1,
      created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_radio_active (is_active)
    ) ENGINE=InnoDB
  `);

  const seeds = [
    ["NOAH — Top Tracks", "NOAH", "https://open.spotify.com/artist/31aMmlq8isIAgojvmIwiS4"],
    ["Seperti Seharusnya", "NOAH", "https://open.spotify.com/album/4EneY8crCrt61L7siIXtkS"],
    ["Bintang di Surga", "NOAH", "https://open.spotify.com/album/2GKTEV4wdVmeVhNpyHeDav"],
    ["Second Chance", "NOAH", "https://open.spotify.com/album/0njrWiWccPuh34w5646OWe"],
    ["Taman Langit", "NOAH", "https://open.spotify.com/album/5gDL99IQ3ZnsrbuhgI7dc1"],
    ["Hari Yang Cerah", "NOAH", "https://open.spotify.com/album/0uK0wsKPF8JQOBl54F11xI"],
    ["Keterkaitan Keterikatan", "NOAH", "https://open.spotify.com/album/5pkOZs3oUgFRBo7mbK4CUp"],
  ];

  const [existing] = await conn.query("SELECT spotify_url FROM radio_tracks");
  const known = new Set(existing.map((row) => row.spotify_url));
  const missing = seeds.filter(([, , url]) => !known.has(url));

  if (missing.length) {
    await conn.query(
      "INSERT INTO radio_tracks (title, artist, spotify_url, is_active) VALUES ?",
      [missing.map(([title, artist, url]) => [title, artist, url, 1])]
    );
    console.log(`Seed radio: ${missing.length} playlist NOAH ditambahkan.`);
  } else {
    console.log("Seed radio: semua playlist NOAH sudah ada.");
  }

  await conn.end();
  console.log("Migrasi radio_tracks selesai.");
}

main().catch((err) => {
  console.error("Gagal migrasi radio_tracks:", err.message);
  console.error("Pastikan MySQL berjalan dan database konser_tiket sudah dibuat.");
  process.exit(1);
});
