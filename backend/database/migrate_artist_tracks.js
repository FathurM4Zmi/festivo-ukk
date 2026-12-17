import "dotenv/config";
import mysql from "mysql2/promise";

const {
  DB_HOST = "127.0.0.1",
  DB_PORT = "3306",
  DB_USER = "root",
  DB_PASSWORD = "",
  DB_NAME = "konser_tiket",
} = process.env;

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS artist_tracks (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  artist_id     BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(150)    NOT NULL,
  preview_url   VARCHAR(500)    NOT NULL,
  spotify_url   VARCHAR(500)    NULL,
  sort_order    INT             NOT NULL DEFAULT 0,
  is_active     TINYINT(1)      NOT NULL DEFAULT 1,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_artist_tracks_artist (artist_id, sort_order),
  CONSTRAINT fk_artist_tracks_artist FOREIGN KEY (artist_id) REFERENCES artists(id) ON DELETE CASCADE
) ENGINE=InnoDB;
`;

const TRACKS = [
  [1, "Hati-Hati di Jalan", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bb/50/cd/bb50cd11-dbbc-f84e-1244-f1b786af7ab4/mzaf_15441108959417505948.plus.aac.p.m4a", "https://open.spotify.com/search/Hati-Hati%20di%20Jalan%20Tulus", 1],
  [1, "Monokrom", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f0/7b/00/f07b00d4-cea0-79f0-3062-7e2b2d2d274a/mzaf_7698224852945153762.plus.aac.p.m4a", "https://open.spotify.com/search/Monokrom%20Tulus", 2],
  [2, "Could It Be", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/43/15/cf/4315cf52-00a9-37c8-995e-0557a5b44ecb/mzaf_8363469102993865692.plus.aac.p.m4a", "https://open.spotify.com/search/Could%20It%20Be%20Raisa", 1],
  [2, "Serba Salah", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d8/8e/06/d88e0644-77b7-59ad-46f7-20e2f0609cda/mzaf_16273269017835351674.plus.aac.p.m4a", "https://open.spotify.com/search/Serba%20Salah%20Raisa", 2],
  [3, "Evaluasi", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e5/85/71/e5857129-81fe-af96-6cfb-b65ff4ceece5/mzaf_14656300697032295530.plus.aac.p.m4a", "https://open.spotify.com/search/Evaluasi%20Hindia", 1],
  [3, "Secukupnya", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ff/17/6a/ff176a90-1a96-7dd1-c03d-81a29ac29ee6/mzaf_5673156734390336404.plus.aac.p.m4a", "https://open.spotify.com/search/Secukupnya%20Hindia", 2],
  [4, "Satu Bulan", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/12/9a/78/129a78bb-9c6f-75dc-fc5d-877a19e8c0bf/mzaf_8421330473577576783.plus.aac.p.m4a", "https://open.spotify.com/search/Satu%20Bulan%20Bernadya", 1],
  [4, "Untungnya, Hidup Harus Tetap Berjalan", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/49/ff/48/49ff48c0-c632-7fdd-2e15-2879a6a9e51e/mzaf_815192612749261657.plus.aac.p.m4a", "https://open.spotify.com/search/Untungnya%20Hidup%20Harus%20Tetap%20Berjalan%20Bernadya", 2],
  [5, "Dan", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/98/08/f7/9808f7ad-8328-7780-5d22-aa52b878bd45/mzaf_13785359830703877395.plus.aac.p.m4a", "https://open.spotify.com/search/Dan%20Sheila%20On%207", 1],
  [5, "Melompat Lebih Tinggi", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5e/79/8f/5e798fc4-a457-d276-b52e-474fee024ea5/mzaf_16890936353420569488.plus.aac.p.m4a", "https://open.spotify.com/search/Melompat%20Lebih%20Tinggi%20Sheila%20On%207", 2],
];

async function main() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  console.log("Membuat tabel artist_tracks ...");
  await conn.query(CREATE_TABLE);

  const [existing] = await conn.query("SELECT COUNT(*) AS total FROM artist_tracks");
  if (Number(existing[0].total) > 0) {
    console.log(`Tabel sudah berisi ${existing[0].total} lagu, seed dilewati.`);
    await conn.end();
    return;
  }

  const [artists] = await conn.query("SELECT id FROM artists");
  const validIds = new Set(artists.map((a) => Number(a.id)));
  const rows = TRACKS.filter(([artistId]) => validIds.has(artistId));
  if (!rows.length) {
    console.log("Tidak ada artis yang cocok, seed lagu dilewati.");
    await conn.end();
    return;
  }

  await conn.query(
    "INSERT INTO artist_tracks (artist_id, title, preview_url, spotify_url, sort_order) VALUES ?",
    [rows]
  );
  console.log(`Selesai. ${rows.length} lagu preview ditambahkan.`);
  await conn.end();
}

main().catch((err) => {
  console.error("\nGagal migrasi artist_tracks:", err.message);
  process.exit(1);
});
