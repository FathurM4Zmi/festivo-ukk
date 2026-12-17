/**
 * Metode pembayaran manual (transfer bank / QRIS manual) sesuai BRD:
 * MVP tanpa payment gateway otomatis — pelanggan transfer lalu unggah bukti.
 * Nilai `id` disimpan apa adanya di kolom orders.payment_method (maks 50 karakter).
 */
export const PAYMENT_METHODS = [
  {
    id: 'Transfer BCA',
    group: 'Transfer Bank',
    name: 'Transfer BCA',
    desc: 'Transfer ke rekening BCA a.n. PT Festivo Nusantara',
    mark: 'BCA',
    color: '#0060AF',
    account: '1234567890',
    holder: 'PT Festivo Nusantara',
  },
  {
    id: 'Transfer Mandiri',
    group: 'Transfer Bank',
    name: 'Transfer Mandiri',
    desc: 'Transfer ke rekening Mandiri a.n. PT Festivo Nusantara',
    mark: 'MDR',
    color: '#003D79',
    account: '1370012345678',
    holder: 'PT Festivo Nusantara',
  },
  {
    id: 'Transfer BRI',
    group: 'Transfer Bank',
    name: 'Transfer BRI',
    desc: 'Transfer ke rekening BRI a.n. PT Festivo Nusantara',
    mark: 'BRI',
    color: '#00529C',
    account: '0021012345678',
    holder: 'PT Festivo Nusantara',
  },
  {
    id: 'Transfer BNI',
    group: 'Transfer Bank',
    name: 'Transfer BNI',
    desc: 'Transfer ke rekening BNI a.n. PT Festivo Nusantara',
    mark: 'BNI',
    color: '#F15A22',
    account: '0123456789',
    holder: 'PT Festivo Nusantara',
  },
  {
    id: 'QRIS',
    group: 'QRIS',
    name: 'QRIS',
    desc: 'Pembayaran manual dengan memindai kode QRIS dari admin',
    mark: 'QR',
    color: '#B32E2E',
    account: null,
    holder: 'PT Festivo Nusantara',
  },
];

export const DEFAULT_PAYMENT_METHOD = PAYMENT_METHODS[0].id;

export const findPaymentMethod = (id) =>
  PAYMENT_METHODS.find((method) => method.id === id) || null;

/** Kontak admin untuk bantuan (dipakai di detail pesanan & profil). */
export const SUPPORT = {
  phone: '0821-1205-891',
  whatsappUrl: 'https://wa.me/628211205891',
  email: 'support@festivo.id',
};
