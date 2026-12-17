import React from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';

/** S-01 Splash — tampil saat aplikasi memeriksa token sesi. */
export default function SplashScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.center}>
        <View style={styles.logoWrap}>
          <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.tagline}>Beli tiket konser dalam tiga menit,{'\n'}tiket langsung masuk ke ponsel.</Text>
      </View>
      <View style={styles.footer}>
        <ActivityIndicator color={COLORS.primary} />
        <Text style={styles.loadingText}>Memeriksa sesi…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: SPACING.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logoWrap: {
    width: 168,
    height: 122,
    borderRadius: RADIUS.xxl,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  logo: { width: 144, height: 100 },
  brand: { color: COLORS.text, fontSize: FONTS.sizes.display, fontWeight: '800', letterSpacing: -0.8 },
  tagline: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: SPACING.sm,
  },
  footer: { alignItems: 'center', gap: 10, paddingBottom: 48 },
  loadingText: { color: COLORS.textMuted, fontSize: 11 },
});
