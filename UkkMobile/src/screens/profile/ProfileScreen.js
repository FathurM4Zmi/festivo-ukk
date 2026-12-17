import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Linking, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import EmptyState from '../../components/EmptyState';
import { useApp } from '../../context/AppContext';
import { SUPPORT } from '../../data/paymentChannels';

/** S-13 Profil — FRD F-14 (tampilan data akun, tanpa ubah profil karena gap API). */
export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useApp();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setShowLogoutModal(false);
      navigation.navigate('Home');
    } finally {
      setLoggingOut(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.headerTitle}>Profil</Text>
          <Text style={styles.headerSub}>Kelola akun Festivo kamu</Text>
        </View>
        <EmptyState
          icon="person-circle-outline"
          title="Belum masuk"
          message="Masuk atau daftar untuk membeli tiket dan menyimpan tiket digitalmu."
          actionLabel="Masuk"
          onAction={() => navigation.navigate('Login')}
          secondaryLabel="Belum punya akun? Daftar"
          onSecondary={() => navigation.navigate('Register')}
        />
      </View>
    );
  }

  const initials = user.name?.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.headerTitle}>Profil</Text>
          <Text style={styles.headerSub}>Informasi akun Festivo kamu</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name="person-outline" size={12} color={COLORS.primary} />
            <Text style={styles.roleText}>Pelanggan</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Akun</Text>
          <View style={styles.card}>
            <InfoRow icon="person-outline" label="Nama Lengkap" value={user.name || '-'} />
            <View style={styles.divider} />
            <InfoRow icon="mail-outline" label="Email" value={user.email || '-'} />
            <View style={styles.divider} />
            <InfoRow icon="call-outline" label="Nomor Telepon" value={user.phone || 'Belum diisi'} />
          </View>
          <Text style={styles.gapNote}>
            Perubahan data akun belum tersedia di aplikasi. Hubungi admin bila data perlu diperbarui.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bantuan</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => Linking.openURL(SUPPORT.whatsappUrl)}
              activeOpacity={0.8}
            >
              <View style={styles.menuIcon}>
                <Ionicons name="logo-whatsapp" size={17} color={COLORS.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Hubungi Admin</Text>
                <Text style={styles.menuSub}>WhatsApp {SUPPORT.phone}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => Linking.openURL(`mailto:${SUPPORT.email}`)}
              activeOpacity={0.8}
            >
              <View style={styles.menuIcon}>
                <Ionicons name="mail-outline" size={17} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>Email Support</Text>
                <Text style={styles.menuSub}>{SUPPORT.email}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setShowLogoutModal(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={18} color={COLORS.error} />
          <Text style={styles.logoutText}>Keluar Akun</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Festivo v1.0.0</Text>
      </ScrollView>

      <Modal visible={showLogoutModal} transparent animationType="fade" onRequestClose={() => setShowLogoutModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Image source={require('../../../assets/logo.png')} style={styles.modalLogo} resizeMode="contain" />
            </View>
            <Text style={styles.modalTitle}>Keluar akun?</Text>
            <Text style={styles.modalText}>Sesi dan cache tiket di perangkat ini akan dihapus. Kamu bisa masuk kembali kapan saja.</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowLogoutModal(false)}
                disabled={loggingOut}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={confirmLogout}
                disabled={loggingOut}
                activeOpacity={0.85}
              >
                <Text style={styles.modalConfirmText}>{loggingOut ? 'Memproses...' : 'Keluar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={16} color={COLORS.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.md, backgroundColor: COLORS.surface },
  headerTitle: { color: COLORS.text, fontSize: FONTS.sizes.xxl, fontWeight: '800', letterSpacing: -0.4 },
  headerSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },

  profileCard: {
    alignItems: 'center', padding: SPACING.xl, gap: 4,
    backgroundColor: COLORS.surface, margin: SPACING.xl, marginBottom: SPACING.md,
    borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 24, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  initials: { color: '#fff', fontSize: 24, fontWeight: '800' },
  name: { color: COLORS.text, fontSize: FONTS.sizes.xl, fontWeight: '800' },
  email: { color: COLORS.textSecondary, fontSize: 12 },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8,
    backgroundColor: 'rgba(124,92,255,0.08)', borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  roleText: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },

  section: { paddingHorizontal: SPACING.xl, marginTop: SPACING.md, gap: 8 },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  infoIcon: {
    width: 36, height: 36, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(124,92,255,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  infoLabel: { color: COLORS.textMuted, fontSize: 11 },
  infoValue: { color: COLORS.text, fontSize: 13, fontWeight: '600', marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: SPACING.md },
  gapNote: { color: COLORS.textMuted, fontSize: 11, lineHeight: 16 },

  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  menuIcon: {
    width: 36, height: 36, borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardLight, alignItems: 'center', justifyContent: 'center',
  },
  menuLabel: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  menuSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: SPACING.xl, marginTop: SPACING.xl, minHeight: 50,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border,
  },
  logoutText: { color: COLORS.error, fontSize: 14, fontWeight: '700' },
  version: { color: COLORS.textMuted, fontSize: 11, textAlign: 'center', marginTop: SPACING.lg },

  modalBackdrop: { flex: 1, backgroundColor: COLORS.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: {
    width: '100%', maxWidth: 340, backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl, padding: 22, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  modalIcon: {
    width: 52, height: 52, borderRadius: RADIUS.lg, backgroundColor: COLORS.cardLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  modalLogo: { width: 84, height: 56 },
  modalTitle: { color: COLORS.text, fontSize: 17, fontWeight: '700', marginBottom: 6 },
  modalText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 20, textAlign: 'center' },
  modalActions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  modalCancelBtn: {
    flex: 1, minHeight: 46, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  modalCancelText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 13 },
  modalConfirmBtn: {
    flex: 1, minHeight: 46, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.error,
  },
  modalConfirmText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
