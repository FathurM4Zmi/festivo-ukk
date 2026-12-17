import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { secureGet, secureSet, secureRemove } from '../utils/storage';

/**
 * Alamat backend Express.
 * - Android emulator : 10.0.2.2 (localhost komputer host)
 * - iOS / web        : localhost
 * - HP fisik         : IP LAN komputer host, dideteksi otomatis dari host Expo
 * Override manual lewat EXPO_PUBLIC_API_URL.
 */
const API_PORT = 4000;
const TOKEN_KEY = 'festivo_auth_token';
const REQUEST_TIMEOUT_MS = 15000;

const isIpv4 = (host) => /^\d{1,3}(\.\d{1,3}){3}$/.test(host);

const getExpoHost = () => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    '';
  return String(hostUri).replace(/^[a-z]+:\/\//i, '').split(':')[0];
};

const inferDevHost = () => {
  const host = getExpoHost();
  if (host && (isIpv4(host) || host === 'localhost')) {
    if (Platform.OS === 'android' && (host === 'localhost' || host === '127.0.0.1')) {
      return '10.0.2.2';
    }
    return host;
  }
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
};

const DEFAULT_URL = `http://${inferDevHost()}:${API_PORT}/api`;

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_URL).replace(/\/$/, '');

/** Origin backend tanpa suffix /api, dipakai untuk aset seperti /uploads. */
export const API_ORIGIN = API_URL.replace(/\/api$/, '');

/** Ubah path aset relatif dari backend menjadi URL absolut. */
export const resolveAssetUrl = (value) => {
  if (!value) return null;
  const path = String(value);
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

export class ApiError extends Error {
  constructor(message, status = 0, errors = null, code = null) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

/* ------------------------------ Token & sesi ------------------------------ */

let authToken = null;
let unauthorizedHandler = null;

export const getAuthToken = () => authToken;

export const setAuthToken = async (token) => {
  authToken = token || null;
  if (authToken) await secureSet(TOKEN_KEY, authToken);
  else await secureRemove(TOKEN_KEY);
};

/** Muat token tersimpan saat aplikasi dibuka kembali. */
export const restoreAuthToken = async () => {
  const stored = await secureGet(TOKEN_KEY);
  authToken = stored || null;
  return authToken;
};

/** Dipanggil AppContext untuk menangani 401 secara global (hapus sesi + ke Login). */
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

/* ------------------------------ Status jaringan ------------------------------ */

let online = true;
const networkListeners = new Set();

const setOnline = (next) => {
  if (online === next) return;
  online = next;
  networkListeners.forEach((listener) => listener(online));
};

export const isOnline = () => online;
export const subscribeNetwork = (listener) => {
  networkListeners.add(listener);
  return () => networkListeners.delete(listener);
};

/* --------------------------------- Request --------------------------------- */

const connectionError = (code = 'network') => {
  if (__DEV__) console.warn('[api] Tidak dapat menghubungi server:', API_URL);
  const error = new ApiError(
    code === 'timeout' ? 'Koneksi lambat, coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.',
    0,
    null,
    code
  );
  error.apiUrl = API_URL;
  return error;
};

const defaultMessageForStatus = (status) => {
  if (status === 401) return 'Sesi telah berakhir. Silakan masuk kembali.';
  if (status === 403) return 'Anda tidak memiliki akses untuk tindakan ini.';
  if (status === 404) return 'Data tidak ditemukan.';
  if (status >= 500) return 'Terjadi kesalahan pada server.';
  return 'Terjadi kesalahan, coba lagi.';
};

async function parseResponse(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      payload.message || defaultMessageForStatus(response.status),
      response.status,
      payload.errors || null
    );
  }
  return payload;
}

async function fetchWithTimeout(url, options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw connectionError('timeout');
    throw connectionError('network');
  } finally {
    clearTimeout(timer);
  }
}

export async function request(path, options = {}) {
  const { method = 'GET', body, token, headers: extraHeaders, skipAuthHandler = false } = options;
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  const bearer = token ?? authToken;
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  let response;
  try {
    response = await fetchWithTimeout(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    setOnline(false);
    throw err;
  }

  setOnline(true);

  if (response.status === 401 && !skipAuthHandler && bearer && unauthorizedHandler) {
    unauthorizedHandler();
  }

  return parseResponse(response);
}

/** Unggah file multipart (mis. bukti pembayaran). */
export async function upload(path, file, fields = {}, options = {}) {
  const { method = 'POST', token } = options;
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') form.append(key, value);
  });

  if (file?.file) {
    // Web: objek File asli dari input file
    form.append(file.fieldName || 'payment_proof', file.file, file.name || 'bukti.jpg');
  } else if (file?.uri) {
    const name = file.fileName || file.name || `bukti-${Date.now()}.jpg`;
    const type = file.mimeType || file.type || 'image/jpeg';
    form.append(file.fieldName || 'payment_proof', { uri: file.uri, name, type });
  }

  const headers = {};
  const bearer = token ?? authToken;
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  let response;
  try {
    response = await fetchWithTimeout(`${API_URL}${path}`, { method, headers, body: form });
  } catch (err) {
    setOnline(false);
    throw err;
  }

  setOnline(true);

  if (response.status === 401 && bearer && unauthorizedHandler) {
    unauthorizedHandler();
  }

  return parseResponse(response);
}

/** Ambil pesan error yang layak ditampilkan (bahasa Indonesia). */
export const getErrorMessage = (err) => {
  if (!err) return 'Terjadi kesalahan, coba lagi.';
  if (err.status >= 500) return 'Terjadi kesalahan pada server, coba lagi.';
  return err.message || 'Terjadi kesalahan, coba lagi.';
};
