import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import ScreenHeader from '../../components/ScreenHeader';
import { copyToClipboard } from '../../utils/platformUtils';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { findPaymentMethod, SUPPORT } from '../../data/paymentChannels';

/** S-08 Instruksi Bayar — FRD F-ORD-01 langkah 6 & F-ORD-02. */
export default function PaymentInstructionScreen({ route, navigation }) {
  const { order } = route.params;
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(null);
  const method = findPaymentMethod(order.payment_method);

  const handleCopy = async (key, value) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    }
  };

  const steps = [
    'Transfer tepat sesuai total pembayaran ke rekening tujuan.',
    'Simpan foto atau screenshot bukti transfer.',
    'Tekan tombol "Upload Bukti Pembayaran" dan unggah bukti tersebut.',
    'Tunggu admin memverifikasi pembayaran. Tiket digital terbit otomatis setelah status Lunas.',
  ];

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Instruksi Pembayaran"
        subtitle={order.order_code}
        onBack={() => navigation.navigate('MainTabs', { screen: 'Orders' })}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 150 }]}
      >
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={24} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>Pesanan berhasil dibuat</Text>
          <Text style={styles.successSub}>Selesaikan pembayaran agar pesanan dapat diverifikasi admin.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Kode Pesanan</Text>
              <Text style={styles.orderCode}>{order.order_code}</Text>
            </View>
            <TouchableOpacity
              style={styles.copyBtn}
              onPress={() => handleCopy('order', order.order_code)}
              activeOpacity={0.8}
            >
              <Ionicons name={copied === 'order' ? 'checkmark' : 'copy-outline'} size={15} color={COLORS.primary} />
              <Text style={styles.copyText}>{copied === 'order' ? 'Tersalin' : 'Salin'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Total Pembayaran</Text>
            <Text style={styles.amountValue}>{formatRupiah(order.total_amount)}</Text>
          </View>
          <Text style={styles.amountNote}>Transfer harus tepat sesuai nominal di atas.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tujuan Pembayaran</Text>
          {method ? (
            <>
              <View style={styles.methodHeader}>
                <View style={[styles.mark, { backgroundColor: method.color }]}>
                  <Text style={styles.markText}>{method.mark}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.methodName}>{method.name}</Text>
                  <Text style={styles.methodDesc}>{method.desc}</Text>
                </View>
              </View>

              {method.account ? (
                <>
                  <View style={styles.accountRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Nomor Rekening</Text>
                      <Text style={styles.accountNumber}>{method.account}</Text>
                      <Text style={styles.accountHolder}>a.n. {method.holder}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.copyBtn}
                      onPress={() => handleCopy('account', method.account)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name={copied === 'account' ? 'checkmark' : 'copy-outline'} size={15} color={COLORS.primary} />
                      <Text style={styles.copyText}>{copied === 'account' ? 'Tersalin' : 'Salin'}</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={styles.qrisBox}>
                  <Ionicons name="qr-code-outline" size={28} color={COLORS.primary} />
                  <Text style={styles.qrisText}>
                    Hubungi admin melalui WhatsApp {SUPPORT.phone} untuk mendapatkan kode QRIS, lalu pindai dan bayar sesuai total.
                  </Text>
                  <TouchableOpacity
                    style={styles.waBtn}
                    onPress={() => Linking.openURL(SUPPORT.whatsappUrl)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="logo-whatsapp" size={16} color="#fff" />
                    <Text style={styles.waBtnText}>Hubungi Admin</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <Text style={styles.methodDesc}>Metode pembayaran belum dipilih. Hubungi admin untuk instruksi transfer.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Langkah Pembayaran</Text>
          {steps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
          <View style={styles.deadlineBox}>
            <Ionicons name="time-outline" size={16} color={COLORS.info} />
            <Text style={styles.deadlineText}>
              Segera selesaikan pembayaran dan unggah bukti. Pesanan dibuat pada {formatDateTime(order.created_at)}.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.detailLink}
          onPress={() => navigation.navigate('OrderDetail', { orderId: order.id, order })}
          activeOpacity={0.8}
        >
          <Text style={styles.detailLinkText}>Lihat Detail Pesanan</Text>
          <Ionicons name="chevron-forward" size={15} color={COLORS.primary} />
        </TouchableOpacity>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <GradientButton
          title="Upload Bukti Pembayaran"
          onPress={() => navigation.navigate('UploadProof', { order })}
          icon={<Ionicons name="cloud-upload-outline" size={17} color="#fff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.md },

  successCard: {
    alignItems: 'center', paddingVertical: SPACING.lg, gap: 6,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border,
  },
  successIcon: {
    width: 48, height: 48, borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(52,211,153,0.12)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  successTitle: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  successSub: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', paddingHorizontal: 24 },

  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  cardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  label: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderCode: { color: COLORS.primary, fontSize: 17, fontWeight: '800', marginTop: 3, letterSpacing: 0.3 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    minHeight: 40, paddingHorizontal: 12,
    backgroundColor: 'rgba(124,92,255,0.08)', borderRadius: RADIUS.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  copyText: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: SPACING.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  amountLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  amountValue: { color: COLORS.primary, fontSize: FONTS.sizes.xxl, fontWeight: '800' },
  amountNote: { color: COLORS.textMuted, fontSize: 11, marginTop: 6 },

  methodHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 46, height: 32, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  methodName: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  methodDesc: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2, lineHeight: 17 },

  accountRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginTop: SPACING.md, padding: SPACING.md,
    backgroundColor: COLORS.cardLight, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  accountNumber: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginTop: 3, letterSpacing: 0.5 },
  accountHolder: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },

  qrisBox: { alignItems: 'center', gap: 10, marginTop: SPACING.md, padding: SPACING.md, backgroundColor: COLORS.cardLight, borderRadius: RADIUS.md },
  qrisText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  waBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 44, paddingHorizontal: 18,
    backgroundColor: COLORS.accent, borderRadius: RADIUS.md,
  },
  waBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  stepNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(124,92,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  stepNumText: { color: COLORS.primary, fontSize: 11, fontWeight: '800' },
  stepText: { flex: 1, color: COLORS.textSecondary, fontSize: 12, lineHeight: 19 },
  deadlineBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginTop: 6, padding: SPACING.md,
    backgroundColor: 'rgba(61,224,255,0.08)', borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: 'rgba(61,224,255,0.2)',
  },
  deadlineText: { flex: 1, color: COLORS.info, fontSize: 11, lineHeight: 17 },

  detailLink: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    minHeight: 44,
  },
  detailLinkText: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },

  footer: {
    paddingHorizontal: SPACING.xl, paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
});
