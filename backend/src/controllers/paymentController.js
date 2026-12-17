import crypto from "node:crypto";
import QRCode from "qrcode";
import pool from "../config/db.js";
import { asyncHandler, HttpError } from "../utils/http.js";
import { generateTicketCode } from "../utils/code.js";

const PROVIDER = process.env.PAYMENT_PROVIDER || "mock";
const EXPIRY_MINUTES = Number(process.env.PAYMENT_EXPIRY_MINUTES || 30);
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || "festivo-dev-secret";
const BASE_URL = (
  process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 4000}`
).replace(/\/$/, "");

const makeReference = () =>
  `PAY-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;

/** Ambil pembayaran + data pesanan terkait. */
const loadPayment = async (reference, conn = pool) => {
  const [rows] = await conn.query(
    `SELECT p.*, o.order_code, o.status AS order_status, o.total_amount AS order_total,
            e.title AS event_title, e.venue, e.city, e.event_date
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     JOIN events e ON e.id = o.event_id
     WHERE p.reference = ?`,
    [reference],
  );
  return rows[0] || null;
};

/** Buat tiket untuk semua item pesanan lalu tandai pesanan lunas. */
const activateOrder = async (conn, orderId) => {
  const [items] = await conn.query(
    "SELECT id, quantity FROM order_items WHERE order_id = ?",
    [orderId],
  );

  let count = 0;
  for (const item of items) {
    for (let i = 0; i < Number(item.quantity); i += 1) {
      await conn.query(
        "INSERT INTO tickets (order_item_id, ticket_code) VALUES (?, ?)",
        [item.id, generateTicketCode()],
      );
      count += 1;
    }
  }

  await conn.query(
    "UPDATE orders SET status = 'paid', paid_at = COALESCE(paid_at, NOW()) WHERE id = ?",
    [orderId],
  );
  return count;
};

const toPublic = (payment) => ({
  reference: payment.reference,
  provider: payment.provider,
  amount: Number(payment.amount),
  status: payment.status,
  payment_method: payment.payment_method,
  payment_url: payment.payment_url,
  expires_at: payment.expires_at,
  paid_at: payment.paid_at,
  order_id: payment.order_id,
  order_code: payment.order_code,
  order_status: payment.order_status,
  event_title: payment.event_title,
  venue: payment.venue,
  city: payment.city,
  event_date: payment.event_date,
});

/* ------------------------------ CUSTOMER ------------------------------ */

const isQris = (method) => String(method || "").toLowerCase().includes("qris");

/** Tambahkan gambar QR demo (QRIS) pada data pembayaran. */
const withQr = async (payment) => {
  const data = toPublic(payment);
  if (isQris(data.payment_method) && data.payment_url) {
    data.qr_payload = data.payment_url;
    data.qr_image = await QRCode.toDataURL(data.payment_url, {
      width: 512,
      margin: 1,
      color: { dark: "#0A0A1A", light: "#FFFFFF" },
    });
  }
  return data;
};

/** POST /api/payments/charge  { order_id, payment_method? } */
export const createCharge = asyncHandler(async (req, res) => {
  const orderId = Number(req.body.order_id);
  if (!orderId) throw new HttpError(422, "order_id wajib diisi.");

  const [rows] = await pool.query("SELECT * FROM orders WHERE id = ?", [orderId]);
  if (!rows.length) throw new HttpError(404, "Pesanan tidak ditemukan.");
  const order = rows[0];

  if (order.user_id !== req.user.id && req.user.role !== "admin") {
    throw new HttpError(403, "Anda tidak berhak membayar pesanan ini.");
  }
  if (order.status === "paid") {
    throw new HttpError(422, "Pesanan ini sudah dibayar.");
  }
  if (!["pending", "rejected"].includes(order.status)) {
    throw new HttpError(422, "Pesanan pada status ini tidak dapat dibayar.");
  }

  const [existing] = await pool.query(
    "SELECT * FROM payments WHERE order_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [orderId],
  );
  if (existing.length) {
    const current = existing[0];
    if (!current.expires_at || new Date(current.expires_at) > new Date()) {
      const data = await loadPayment(current.reference);
      return res.json({ success: true, data: await withQr(data) });
    }
    await pool.query("UPDATE payments SET status = 'expired' WHERE id = ?", [current.id]);
  }

  const reference = makeReference();
  const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000);
  const paymentUrl = `${BASE_URL}/pay/${reference}`;

  const [result] = await pool.query(
    `INSERT INTO payments (order_id, reference, provider, amount, status, payment_method, payment_url, expires_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
    [
      orderId,
      reference,
      PROVIDER,
      order.total_amount,
      req.body.payment_method || null,
      paymentUrl,
      expiresAt,
    ],
  );

  if (req.body.payment_method) {
    await pool.query("UPDATE orders SET payment_method = ? WHERE id = ?", [
      req.body.payment_method,
      orderId,
    ]);
  }

  const data = await loadPayment(reference);
  res.status(201).json({
    success: true,
    message: "Transaksi pembayaran dibuat. Buka payment_url untuk membayar.",
    data: await withQr(data),
  });
});

/** GET /api/payments/:reference */
export const getPayment = asyncHandler(async (req, res) => {
  const payment = await loadPayment(req.params.reference);
  if (!payment) throw new HttpError(404, "Transaksi pembayaran tidak ditemukan.");

  if (
    payment.status === "pending" &&
    payment.expires_at &&
    new Date(payment.expires_at) <= new Date()
  ) {
    await pool.query("UPDATE payments SET status = 'expired' WHERE id = ?", [payment.id]);
    payment.status = "expired";
  }

  res.json({ success: true, data: await withQr(payment) });
});

/** POST /api/payments/:reference/pay — simulasi pembayaran berhasil (mock). */
export const payPayment = asyncHandler(async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT * FROM payments WHERE reference = ? FOR UPDATE",
      [req.params.reference],
    );
    if (!rows.length) throw new HttpError(404, "Transaksi pembayaran tidak ditemukan.");
    const payment = rows[0];

    if (payment.status === "paid") {
      await conn.commit();
      const data = await loadPayment(payment.reference);
      return res.json({
        success: true,
        message: "Pembayaran sudah diterima sebelumnya.",
        data: toPublic(data),
      });
    }
    if (payment.status !== "pending") {
      throw new HttpError(422, `Transaksi berstatus ${payment.status} dan tidak dapat dibayar.`);
    }
    if (payment.expires_at && new Date(payment.expires_at) <= new Date()) {
      await conn.query("UPDATE payments SET status = 'expired' WHERE id = ?", [payment.id]);
      await conn.commit();
      throw new HttpError(422, "Transaksi sudah kedaluwarsa.");
    }

    await conn.query(
      `UPDATE payments
       SET status = 'paid', paid_at = NOW(), payment_method = COALESCE(?, payment_method),
           payload = ?
       WHERE id = ?`,
      [
        req.body?.payment_method || "Mock Gateway",
        JSON.stringify({ provider: payment.provider, paid_via: "mock-page" }),
        payment.id,
      ],
    );

    const ticketCount = await activateOrder(conn, payment.order_id);
    await conn.commit();

    const data = await loadPayment(payment.reference);
    res.json({
      success: true,
      message: `Pembayaran berhasil. ${ticketCount} tiket sudah aktif.`,
      data: { ...toPublic(data), ticket_count: ticketCount },
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/** POST /api/payments/webhook — callback dari provider (HMAC). */
export const paymentWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-payment-signature"];
  const raw = JSON.stringify(req.body || {});
  const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(raw).digest("hex");

  const valid =
    typeof signature === "string" &&
    signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

  if (!valid) throw new HttpError(401, "Signature webhook tidak valid.");

  const { reference, status } = req.body || {};
  if (!reference || !status) {
    throw new HttpError(422, "reference dan status wajib diisi.");
  }

  const payment = await loadPayment(reference);
  if (!payment) throw new HttpError(404, "Transaksi pembayaran tidak ditemukan.");

  if (status === "paid") {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT * FROM payments WHERE reference = ? FOR UPDATE",
        [reference],
      );
      const current = rows[0];
      if (current.status === "paid") {
        await conn.commit();
        return res.json({ success: true, message: "Pembayaran sudah tercatat." });
      }
      await conn.query(
        "UPDATE payments SET status = 'paid', paid_at = NOW(), payload = ? WHERE id = ?",
        [raw, current.id],
      );
      await activateOrder(conn, current.order_id);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } else if (["failed", "expired", "cancelled"].includes(status)) {
    await pool.query("UPDATE payments SET status = ?, payload = ? WHERE reference = ?", [
      status,
      raw,
      reference,
    ]);
  } else {
    throw new HttpError(422, "Status pembayaran tidak dikenal.");
  }

  res.json({ success: true, message: "Webhook diproses." });
});

/* -------------------------------- ADMIN -------------------------------- */

/** GET /api/payments/admin/all */
export const listPayments = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const [rows] = await pool.query(
    `SELECT p.*, o.order_code, u.name AS customer_name, e.title AS event_title
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     JOIN users u ON u.id = o.user_id
     JOIN events e ON e.id = o.event_id
     ORDER BY p.created_at DESC
     LIMIT ?`,
    [limit],
  );
  res.json({ success: true, data: rows });
});

/* ------------------------------ MOCK PAGE ------------------------------ */

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const renderPage = (payment) => {
  const paid = payment.status === "paid";
  const dead = ["expired", "failed", "cancelled"].includes(payment.status);
  const title = paid ? "Pembayaran Berhasil" : dead ? "Transaksi Tidak Aktif" : "Selesaikan Pembayaran";

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} · Festivo Pay</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
    background: radial-gradient(circle at 20% 10%, #ffe1d4, transparent 55%),
                radial-gradient(circle at 85% 85%, #f3e7d3, transparent 55%), #f4eee2;
    color: #17130e;
  }
  .card {
    width: 100%; max-width: 420px; background: #fff; border: 1px solid #17130e;
    border-radius: 24px; padding: 28px; box-shadow: 0 30px 80px -40px rgba(23,19,14,.28);
  }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 800; letter-spacing: .02em; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: linear-gradient(135deg,#ff4d1c,#17130e); }
  h1 { font-size: 20px; margin: 20px 0 4px; }
  p.sub { margin: 0; font-size: 13px; color: #71717a; }
  .amount { font-size: 32px; font-weight: 800; margin: 20px 0 4px; letter-spacing: -.02em; }
  .meta { border-top: 1px dashed #e4e4e7; margin-top: 20px; padding-top: 16px; font-size: 13px; }
  .row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; }
  .row span:first-child { color: #a1a1aa; }
  .row span:last-child { font-weight: 600; text-align: right; }
  button {
    width: 100%; margin-top: 22px; padding: 14px; border: 0; border-radius: 14px; cursor: pointer;
    font-size: 14px; font-weight: 700; color: #fff;
    background: linear-gradient(90deg, #ff4d1c, #d93a0f);
    box-shadow: 0 16px 36px -18px rgba(255,77,28,.55);
  }
  button:disabled { opacity: .6; cursor: default; }
  .badge {
    display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700;
    text-transform: uppercase; letter-spacing: .14em; padding: 6px 10px; border-radius: 999px;
    background: #fff0e8; color: #e8451a;
  }
  .badge.ok { background: #ecfdf5; color: #059669; }
  .badge.bad { background: #fef2f2; color: #dc2626; }
  .note { margin-top: 14px; font-size: 11px; color: #a1a1aa; text-align: center; line-height: 1.6; }
  .result { margin-top: 16px; font-size: 13px; font-weight: 600; color: #059669; text-align: center; }
</style>
</head>
<body>
  <div class="card">
    <div class="brand"><span class="dot"></span> Festivo Pay</div>
    <h1>${title}</h1>
    <p class="sub">${payment.event_title || "Pesanan tiket konser"}</p>

    <div class="amount">${rupiah(payment.amount)}</div>
    <span class="badge ${paid ? "ok" : dead ? "bad" : ""}">${payment.status}</span>

    <div class="meta">
      <div class="row"><span>Kode pesanan</span><span>${payment.order_code}</span></div>
      <div class="row"><span>Referensi</span><span>${payment.reference}</span></div>
      <div class="row"><span>Metode</span><span>${payment.payment_method || "Mock Gateway"}</span></div>
      <div class="row"><span>Berlaku sampai</span><span>${
        payment.expires_at ? new Date(payment.expires_at).toLocaleString("id-ID") : "-"
      }</span></div>
    </div>

    ${
      paid
        ? `<p class="result">Tiket sudah aktif dan dapat dilihat di aplikasi.</p>`
        : dead
          ? `<p class="note">Transaksi ini tidak lagi aktif. Buat transaksi baru dari aplikasi.</p>`
          : `<button id="pay">Bayar Sekarang</button>
             <p class="note">Ini payment gateway simulasi. Tidak ada uang yang benar-benar ditagih.</p>
             <p class="result" id="result" hidden></p>`
    }
  </div>

  ${
    paid || dead
      ? ""
      : `<script>
    const btn = document.getElementById("pay");
    const out = document.getElementById("result");
    btn.addEventListener("click", async () => {
      btn.disabled = true; btn.textContent = "Memproses...";
      try {
        const res = await fetch("/api/payments/${payment.reference}/pay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment_method: "Mock Gateway" }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Pembayaran gagal.");
        out.hidden = false;
        out.textContent = data.message;
        btn.hidden = true;
        setTimeout(() => location.reload(), 1200);
      } catch (err) {
        out.hidden = false;
        out.style.color = "#dc2626";
        out.textContent = err.message;
        btn.disabled = false; btn.textContent = "Bayar Sekarang";
      }
    });
  </script>`
  }
</body>
</html>`;
};

/** GET /pay/:reference — halaman checkout simulasi. */
export const checkoutPage = asyncHandler(async (req, res) => {
  const payment = await loadPayment(req.params.reference);
  if (!payment) {
    res
      .status(404)
      .type("html")
      .send("<h1>Transaksi tidak ditemukan</h1>");
    return;
  }
  res.type("html").send(renderPage(payment));
});
