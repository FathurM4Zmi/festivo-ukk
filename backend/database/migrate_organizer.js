import "dotenv/config";
import mysql from "mysql2/promise";

const {
  DB_HOST = "127.0.0.1",
  DB_PORT = "3306",
  DB_USER = "root",
  DB_PASSWORD = "",
  DB_NAME = "konser_tiket",
} = process.env;

const hasColumn = async (conn, table, column) => {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [DB_NAME, table, column]
  );
  return rows.length > 0;
};

const hasIndex = async (conn, table, index) => {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [DB_NAME, table, index]
  );
  return rows.length > 0;
};

const hasConstraint = async (conn, table, name) => {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? LIMIT 1`,
    [DB_NAME, table, name]
  );
  return rows.length > 0;
};

async function main() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true,
  });

  console.log("1) Menambahkan role 'organizer' pada tabel users ...");
  await conn.query(
    "ALTER TABLE users MODIFY role ENUM('admin','organizer','customer') NOT NULL DEFAULT 'customer'"
  );

  console.log("2) Menambahkan kolom pengajuan pada tabel events ...");
  if (!(await hasColumn(conn, "events", "organizer_id"))) {
    await conn.query("ALTER TABLE events ADD COLUMN organizer_id BIGINT UNSIGNED NULL AFTER poster_url");
  }
  if (!(await hasColumn(conn, "events", "approval_status"))) {
    await conn.query(
      "ALTER TABLE events ADD COLUMN approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved' AFTER sales_status"
    );
  }
  if (!(await hasColumn(conn, "events", "review_note"))) {
    await conn.query("ALTER TABLE events ADD COLUMN review_note VARCHAR(255) NULL AFTER approval_status");
  }
  if (!(await hasColumn(conn, "events", "reviewed_by"))) {
    await conn.query("ALTER TABLE events ADD COLUMN reviewed_by BIGINT UNSIGNED NULL AFTER review_note");
  }
  if (!(await hasColumn(conn, "events", "reviewed_at"))) {
    await conn.query("ALTER TABLE events ADD COLUMN reviewed_at DATETIME NULL AFTER reviewed_by");
  }

  console.log("3) Menambahkan index & foreign key ...");
  if (!(await hasIndex(conn, "events", "idx_events_approval"))) {
    await conn.query("ALTER TABLE events ADD KEY idx_events_approval (approval_status)");
  }
  if (!(await hasIndex(conn, "events", "idx_events_organizer"))) {
    await conn.query("ALTER TABLE events ADD KEY idx_events_organizer (organizer_id)");
  }
  if (!(await hasConstraint(conn, "events", "fk_events_organizer"))) {
    await conn.query(
      "ALTER TABLE events ADD CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE SET NULL"
    );
  }
  if (!(await hasConstraint(conn, "events", "fk_events_reviewer"))) {
    await conn.query(
      "ALTER TABLE events ADD CONSTRAINT fk_events_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL"
    );
  }

  console.log("4) Memastikan akun organizer demo tersedia ...");
  const [existing] = await conn.query("SELECT id FROM users WHERE email = ? LIMIT 1", ["organizer@konser.id"]);
  if (!existing.length) {
    await conn.query(
      `INSERT INTO users (name, email, password, phone, role)
       VALUES (?, ?, ?, ?, 'organizer')`,
      [
        "Organizer Nusantara",
        "organizer@konser.id",
        "$2a$10$TcxeAoYvgblkJBdsx8KWQOarU9xrvDzzqsGZDO.OEpVwhfVebq2pe",
        "081200000003",
      ]
    );
  }

  await conn.end();
  console.log("\nSelesai. Role organizer & alur persetujuan konser siap.");
  console.log("Login organizer : organizer@konser.id / organizer123");
}

main().catch((err) => {
  console.error("\nGagal migrasi:", err.message);
  process.exit(1);
});
