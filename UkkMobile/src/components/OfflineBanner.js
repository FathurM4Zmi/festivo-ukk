import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS } from '../constants/theme';

/** Banner offline global (FRD bagian 11). */
export default function OfflineBanner() {
  const { online } = useApp();
  const insets = useSafeAreaInsets();

  if (online) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { paddingTop: Math.max(insets.top, 6) + 4 }]}>
      <Ionicons name="cloud-offline-outline" size={14} color="#fff" />
      <Text style={styles.text}>Tidak ada koneksi internet. Tiket lunas tetap bisa dibuka dari cache.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: COLORS.error,
  },
  text: { color: '#fff', fontSize: 11, fontWeight: '600', flexShrink: 1 },
});
