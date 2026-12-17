export const MAX_QTY_PER_CLASS = 10;
export const MAX_PROOF_SIZE = 3 * 1024 * 1024;
export const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_NOTE_LENGTH = 1000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Tabel 9.1 FRD — validasi klien. Mengembalikan objek { field: pesan }. */
export const validateRegister = ({ name, email, phone, password }) => {
  const errors = {};
  const trimmedName = String(name || '').trim();
  if (!trimmedName) errors.name = 'Nama wajib diisi';
  else if (trimmedName.length > 100) errors.name = 'Nama maksimal 100 karakter';

  const trimmedEmail = String(email || '').trim();
  if (!trimmedEmail) errors.email = 'Email wajib diisi';
  else if (!EMAIL_RE.test(trimmedEmail)) errors.email = 'Format email tidak valid';

  const trimmedPhone = String(phone || '').trim();
  if (trimmedPhone) {
    const digits = trimmedPhone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 20) errors.phone = 'Nomor telepon 8–20 digit';
  }

  if (!password) errors.password = 'Password wajib diisi';
  else if (String(password).length < 6) errors.password = 'Password minimal 6 karakter';

  return errors;
};

export const validateLogin = ({ email, password }) => {
  const errors = {};
  const trimmedEmail = String(email || '').trim();
  if (!trimmedEmail) errors.email = 'Email wajib diisi';
  else if (!EMAIL_RE.test(trimmedEmail)) errors.email = 'Format email tidak valid';
  if (!password) errors.password = 'Password wajib diisi';
  return errors;
};

export const validateNote = (note) => {
  if (String(note || '').length > MAX_NOTE_LENGTH) return 'Catatan terlalu panjang';
  return null;
};

/** Validasi lokal file bukti pembayaran sebelum memanggil server. */
export const validateProofFile = (asset) => {
  if (!asset) return 'File bukti pembayaran wajib dipilih';
  const type = String(asset.mimeType || asset.type || '').toLowerCase();
  if (type && !ALLOWED_PROOF_TYPES.includes(type)) {
    return 'Format file harus JPG, PNG, atau WEBP';
  }
  if (Number(asset.fileSize || asset.size || 0) > MAX_PROOF_SIZE) {
    return 'Ukuran file maksimal 3 MB';
  }
  return null;
};
