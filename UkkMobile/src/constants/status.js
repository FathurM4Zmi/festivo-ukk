import { COLORS } from './theme';

/** Status pesanan mengikuti state machine FRD bagian 8. */
export const ORDER_STATUS = {
  pending: {
    label: 'Belum Bayar',
    color: COLORS.warning,
    bg: 'rgba(251,191,36,0.16)',
    icon: 'time-outline',
    description: 'Pesanan belum dibayar. Selesaikan pembayaran lalu unggah bukti transfer.',
  },
  waiting_verification: {
    label: 'Menunggu Verifikasi',
    color: COLORS.info,
    bg: 'rgba(61,224,255,0.14)',
    icon: 'hourglass-outline',
    description: 'Bukti pembayaran sudah terkirim. Admin sedang memverifikasi pembayaranmu.',
  },
  paid: {
    label: 'Lunas',
    color: COLORS.success,
    bg: 'rgba(52,211,153,0.14)',
    icon: 'checkmark-circle-outline',
    description: 'Pembayaran telah diverifikasi. Tiket digitalmu siap digunakan.',
  },
  rejected: {
    label: 'Ditolak',
    color: COLORS.error,
    bg: 'rgba(251,113,133,0.14)',
    icon: 'close-circle-outline',
    description: 'Pembayaran ditolak admin. Periksa alasan penolakan lalu unggah ulang bukti.',
  },
  cancelled: {
    label: 'Dibatalkan',
    color: COLORS.textMuted,
    bg: 'rgba(128,122,166,0.18)',
    icon: 'ban-outline',
    description: 'Pesanan dibatalkan. Kuota tiket telah dikembalikan.',
  },
};

export const getOrderStatus = (status) => ORDER_STATUS[status] || ORDER_STATUS.pending;

/** Tab filter riwayat pesanan (FRD F-ORD-03). */
export const ORDER_STATUS_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Belum Bayar' },
  { key: 'waiting_verification', label: 'Menunggu Verifikasi' },
  { key: 'paid', label: 'Lunas' },
  { key: 'rejected', label: 'Ditolak' },
  { key: 'cancelled', label: 'Dibatalkan' },
];
