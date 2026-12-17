const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "Rp1.500.000" — tanpa spasi, tanpa desimal. */
export const formatRupiah = (value) => {
  const number = Math.round(Number(value) || 0);
  const sign = number < 0 ? '-' : '';
  const digits = String(Math.abs(number)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp${sign}${digits}`;
};

/** Backend mengirim "YYYY-MM-DD HH:mm:ss"; ubah aman menjadi Date. */
export const parseDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const raw = String(value).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) ? raw.replace(' ', 'T') : raw;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (n) => String(n).padStart(2, '0');

/** "5 Des 2026" */
export const formatDate = (value) => {
  const date = parseDate(value);
  if (!date) return '-';
  return `${date.getDate()} ${BULAN[date.getMonth()]} ${date.getFullYear()}`;
};

/** "19.30" */
export const formatTime = (value) => {
  const date = parseDate(value);
  if (!date) return '-';
  return `${pad(date.getHours())}.${pad(date.getMinutes())}`;
};

/** "5 Des 2026, 19.30" */
export const formatDateTime = (value) => {
  const date = parseDate(value);
  if (!date) return '-';
  return `${formatDate(date)}, ${formatTime(date)}`;
};

/** Ukuran file ramah pengguna: "1,2 MB" / "840 KB" */
export const formatFileSize = (bytes) => {
  const size = Number(bytes) || 0;
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  if (size >= 1024) return `${Math.round(size / 1024)} KB`;
  return `${size} B`;
};

/** "5 Des 2026" untuk tanggal hari ini / relatif sederhana. */
export const formatDateShort = formatDate;
