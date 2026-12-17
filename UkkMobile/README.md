# 🎫 Festivo Mobile — Aplikasi Pemesanan Tiket Konser

Aplikasi mobile pelanggan (React Native / Expo) yang dibangun sesuai dokumen produk:

- [BRD](../docs/mobile/BRD.md) — kebutuhan bisnis
- [PRD](../docs/mobile/PRD.md) — peta fitur, layar S-01 s.d. S-13, user stories
- [FRD](../docs/mobile/FRD.md) — perilaku fungsi, validasi, state machine pesanan, traceability

Aplikasi terhubung ke REST API backend Express (`/api`) dan database MySQL pada repo yang sama.

---

## ✨ Cakupan Fitur (MVP — F-01 s.d. F-14)

| ID | Fitur | Layar | Implementasi |
| --- | --- | --- | --- |
| F-01 | Splash & cek sesi | S-01 | `src/screens/splash/SplashScreen.js` + `AppContext` (`GET /auth/me`) |
| F-02 | Registrasi akun | S-03 | `src/screens/auth/RegisterScreen.js` |
| F-03 | Login & logout | S-02 | `src/screens/auth/LoginScreen.js` — akun non-customer ditolak |
| F-04 | Katalog konser (cari & filter kota) | S-04 | `src/screens/home/HomeScreen.js` — debounce 400 ms |
| F-05 | Detail konser | S-05 | `src/screens/concerts/ConcertDetailScreen.js` |
| F-06 | Pilih kelas tiket & jumlah | S-06 | `src/screens/tickets/TicketSelectScreen.js` — 1–10 per kelas |
| F-07 | Konfirmasi & buat pesanan | S-07 | `src/screens/orders/CheckoutScreen.js` |
| F-08 | Instruksi pembayaran | S-08 | `src/screens/orders/PaymentInstructionScreen.js` |
| F-09 | Upload bukti pembayaran | S-09 | `src/screens/orders/UploadProofScreen.js` — maks 3 MB |
| F-10 | Riwayat pesanan + filter status | S-10 | `src/screens/orders/OrderHistoryScreen.js` |
| F-11 | Detail pesanan & status | S-11 | `src/screens/orders/OrderDetailScreen.js` — aksi per status |
| F-12 | Tiket digital + QR Code | S-12 | `src/screens/tickets/ETicketScreen.js` — cache offline |
| F-13 | Batalkan pesanan | S-11 | `POST /orders/:id/cancel` + konfirmasi kuota dikembalikan |
| F-14 | Profil pengguna | S-13 | `src/screens/profile/ProfileScreen.js` — baca saja (gap API) |

Pembayaran bersifat **manual** (transfer bank / QRIS manual + verifikasi admin), tanpa payment gateway otomatis — sesuai BRD bagian 4.2.

---

## 🔄 Alur Status Pesanan

```
pending ──upload bukti──▶ waiting_verification ──admin setujui──▶ paid (tiket + QR terbit)
   │                              │
   └──────────batalkan────────────┴──admin tolak──▶ rejected ──upload ulang──▶ waiting_verification
                                  ▼
                              cancelled (kuota dikembalikan)
```

---

## 🧱 Teknologi

- Expo SDK 58 + React Native 0.88 + React 19
- React Navigation (stack + bottom tabs)
- `expo-secure-store` untuk token JWT (Keychain/Keystore; fallback AsyncStorage di web)
- `@react-native-async-storage/async-storage` untuk cache tiket offline
- `expo-image-picker` untuk galeri/kamera bukti pembayaran
- `expo-clipboard` untuk menyalin kode pesanan / nomor rekening
- `react-native-qrcode-svg` sebagai fallback QR bila `qr_image` gagal dirender

---

## 📂 Struktur Folder

```
UkkMobile/
├── App.js                       # Root provider (SafeArea, AppContext, Navigator)
├── src/
│   ├── api/
│   │   ├── client.js            # fetch + timeout 15 dtk, token aman, handler 401, upload multipart
│   │   └── index.js             # endpoint REST sesuai FRD bagian 10
│   ├── components/              # ConcertCard, OfflineBanner, EmptyState, GradientButton, ScreenHeader, QRCodeDisplay
│   ├── constants/               # theme, status pesanan (label/warna/tab)
│   ├── context/AppContext.js    # sesi, login/register/logout, status online, 401 global
│   ├── data/paymentChannels.js  # metode transfer manual + kontak admin
│   ├── navigation/              # AppNavigator (S-01..S-13) + navigationRef
│   ├── screens/                 # splash, auth, home, concerts, tickets, orders, profile
│   └── utils/                   # format Rupiah/tanggal, validasi, analytics, storage, platformUtils
├── app.json
└── package.json
```

---

## 🚀 Cara Menjalankan

### 1. Prasyarat

- Node.js 18+ (disarankan 20+)
- Backend & database sudah berjalan (lihat README utama repo):
  ```bash
  # dari root repo
  npm run setup
  npm run db:setup
  npm run dev:api        # REST API di http://localhost:4000
  ```

### 2. Install dependency mobile

```bash
cd UkkMobile
npm install
```

### 3. Atur alamat API (opsional)

Aplikasi otomatis mendeteksi IP komputer host dari Expo:

- Android emulator → `http://10.0.2.2:4000/api`
- iOS simulator / web → `http://localhost:4000/api`
- HP fisik → IP LAN komputer host (dari `hostUri` Expo)

Override manual bila perlu:

```bash
# UkkMobile/.env
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000/api
```

### 4. Jalankan aplikasi

```bash
npx expo start          # lalu scan QR / tekan a untuk Android, i untuk iOS, w untuk web
```

### 5. Akun demo (dari seed database)

| Role | Email | Password | Hasil di aplikasi |
| --- | --- | --- | --- |
| Pelanggan | `budi@mail.com` | `customer123` | Masuk ke katalog |
| Admin | `admin@konser.id` | `admin123` | Ditolak: "Akun admin hanya dapat menggunakan panel web." |

---

## ✅ Kesesuaian dengan FRD

- **Validasi klien** (`src/utils/validation.js`): nama 1–100, email, password min 6, telepon opsional 8–20 digit, jumlah tiket 1–10 per kelas, bukti JPG/PNG/WEBP ≤ 3 MB, catatan ≤ 1000 karakter.
- **Error handling**: pesan bahasa Indonesia per field dari `errors` server, banner offline global, timeout 15 detik, tombol coba lagi, auto-logout saat 401.
- **Format**: Rupiah `Rp1.500.000`, tanggal `5 Des 2026, 19.30`.
- **Tiket offline**: tiket lunas disimpan di cache lokal (`festivo:tickets:<orderId>`) dan tetap dapat dibuka tanpa jaringan.
- **Analytics**: event `view_event`, `select_ticket`, `create_order`, `upload_proof`, `view_ticket` (`src/utils/analytics.js`).
- **Gap API yang disengaja** (lihat FRD bagian 12): edit profil belum tersedia (`PATCH /auth/me`), notifikasi push, check-in QR, dan `expired_at` auto-cancel belum diimplementasikan.

---

## 🧪 Pemeriksaan

```bash
npx expo lint
npx expo-doctor
```
