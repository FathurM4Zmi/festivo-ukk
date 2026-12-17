import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Penyimpanan aman untuk token sesi.
 * Native: Keychain (iOS) / Keystore (Android) lewat expo-secure-store.
 * Web: fallback AsyncStorage karena SecureStore tidak tersedia di browser.
 */
const isWeb = Platform.OS === 'web';

export const secureGet = async (key) => {
  try {
    if (isWeb) return await AsyncStorage.getItem(key);
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
};

export const secureSet = async (key, value) => {
  try {
    if (isWeb) await AsyncStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  } catch {
    /* abaikan kegagalan penyimpanan */
  }
};

export const secureRemove = async (key) => {
  try {
    if (isWeb) await AsyncStorage.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  } catch {
    /* abaikan */
  }
};

/* ------------------------- Cache lokal non-sensitif ------------------------- */

export const cacheGet = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const cacheSet = async (key, value) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* abaikan */
  }
};

export const cacheRemove = async (key) => {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    /* abaikan */
  }
};

/** Hapus seluruh cache lokal (dipakai saat logout). */
export const clearAllCache = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const removable = keys.filter((key) => key.startsWith('festivo:'));
    if (removable.length) await AsyncStorage.multiRemove(removable);
  } catch {
    /* abaikan */
  }
};

export const CACHE_KEYS = {
  user: 'festivo:user',
  tickets: (orderId) => `festivo:tickets:${orderId}`,
};
