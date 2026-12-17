import { Platform, Alert } from 'react-native';

const normalizeWebAsset = (file) => ({
  uri: URL.createObjectURL(file),
  fileName: file.name,
  mimeType: file.type || 'image/jpeg',
  fileSize: file.size,
  file,
});

/** Pilih gambar dari galeri (native & web). */
export const pickImageFromLibrary = async (options = {}) => {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/jpeg,image/png,image/webp';
      input.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return resolve({ canceled: true });
        return resolve({ canceled: false, assets: [normalizeWebAsset(file)] });
      };
      input.oncancel = () => resolve({ canceled: true });
      input.click();
    });
  }

  try {
    const ImagePicker = require('expo-image-picker');
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin Diperlukan', 'Mohon izinkan akses galeri untuk memilih bukti pembayaran.');
      return { canceled: true };
    }
    return await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      ...options,
    });
  } catch {
    return { canceled: true };
  }
};

/** Ambil foto langsung dari kamera (native & web). */
export const pickImageFromCamera = async (options = {}) => {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/jpeg,image/png,image/webp';
      input.capture = 'environment';
      input.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return resolve({ canceled: true });
        return resolve({ canceled: false, assets: [normalizeWebAsset(file)] });
      };
      input.oncancel = () => resolve({ canceled: true });
      input.click();
    });
  }

  try {
    const ImagePicker = require('expo-image-picker');
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin Diperlukan', 'Mohon izinkan akses kamera untuk memotret bukti pembayaran.');
      return { canceled: true };
    }
    return await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      ...options,
    });
  } catch {
    return { canceled: true };
  }
};

/** Salin teks ke clipboard. Mengembalikan true jika berhasil. */
export const copyToClipboard = async (text) => {
  try {
    const Clipboard = require('expo-clipboard');
    await Clipboard.setStringAsync(String(text));
    return true;
  } catch {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(String(text));
        return true;
      }
    } catch {
      /* abaikan */
    }
    return false;
  }
};
