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
CREATE TABLE IF NOT EXISTS event_tracks (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id      BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(150)    NOT NULL,
  audio_url     VARCHAR(500)    NOT NULL,
  sort_order    INT             NOT NULL DEFAULT 0,
  is_active     TINYINT(1)      NOT NULL DEFAULT 1,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_event_tracks_event (event_id, sort_order),
  CONSTRAINT fk_event_tracks_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB;
`;

async function main() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  console.log("Membuat tabel event_tracks ...");
  await conn.query(CREATE_TABLE);

  const [events] = await conn.query("SELECT id, title FROM events ORDER BY id ASC");
  let inserted = 0;

  for (const event of events) {
    const [existing] = await conn.query(
      "SELECT COUNT(*) AS total FROM event_tracks WHERE event_id = ?",
      [event.id]
    );
    if (Number(existing[0].total) > 0) continue;

    // Ambil preview lagu dari artis yang tampil di konser ini.
    const [tracks] = await conn.query(
      `SELECT at.title, at.preview_url, at.sort_order
       FROM event_artists ea
       JOIN artist_tracks at ON at.artist_id = ea.artist_id
       WHERE ea.event_id = ? AND at.is_active = 1
       ORDER BY at.sort_order ASC, at.id ASC`,
      [event.id]
    );

    if (!tracks.length) {
      console.log(`- ${event.title}: tidak punya lagu artis, dilewati.`);
      continue;
    }

    const values = tracks.map((track, index) => [
      event.id,
      track.title,
      track.preview_url,
      track.sort_order || index + 1,
    ]);

    await conn.query(
      "INSERT INTO event_tracks (event_id, title, audio_url, sort_order) VALUES ?",
      [values]
    );
    inserted += values.length;
    console.log(`- ${event.title}: ${values.length} lagu ditambahkan.`);
  }

  console.log(`\nSelesai. Total ${inserted} lagu konser ditambahkan.`);
  await conn.end();
}

main().catch((err) => {
  console.error("\nGagal migrasi event_tracks:", err.message);
  process.exit(1);
});
