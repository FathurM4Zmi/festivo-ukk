import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl, Modal, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import ScreenHeader from '../../components/ScreenHeader';
import { copyToClipboard } from '../../utils/platformUtils';
import { fetchOrderDetail, cancelOrder, resolveAssetUrl, getErrorMessage } from '../../api';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { getOrderStatus } from '../../constants/status';
import { findPaymentMethod, SUPPORT } from '../../data/paymentChannels';

/** S-11 Detail Pesanan — FRD F-ORD-04 & F-ORD-05. */
export default function OrderDetailScreen({ route, navigation }) {
  const { orderId, order: initialOrder, notice: initialNotice } = route.params || {};
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState(initialOrder || null);
  const [loading, setLoading] = useState(!initialOrder);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(initialNotice || null);
  const [copied, setCopied] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const data = await fetchOrderDetail(orderId);
        setOrder(data);
        setError(null);
      } catch (err) {
        if (err?.status === 404) setError('Pesanan tidak ditemukan.');
        else if (err?.status === 403) setError('Anda tidak berhak melihat pesanan ini.');
        else setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [orderId]
  );

  useFocusEffect(
    useCallback(() => {
      loadOrder();
    }, [loadOrder])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrder({ silent: true });
    setRefreshing(false);
  };

  const handleCopy = async () => {
    if (!order) return;
    const ok = await copyToClipboard(order.order_code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const confirmCancel = async () => {
    if (cancelling || !order) return;
    setCancelling(true);
    try {
      const res = await cancelOrder(order.id);
      setShowCancelModal(false);
      setNotice(res?.message || 'Pesanan dibatalkan dan kuota tiket dikembalikan.');
      await loadOrder({ silent: true });
    } catch (err) {
      setShowCancelModal(false);
      setError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Orders' });
  };

  if (loading && !order) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Detail Pesanan" onBack={goBack} />
        <View style={styles.stateBox}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.stateText}>Memuat pesanan…</Text>
        </View>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Detail Pesanan" onBack={goBack} />
        <View style={styles.stateBox}>
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.textMuted} />
          <Text style={styles.stateTitle}>{error || 'Pesanan tidak ditemukan.'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadOrder()}>
            <Text style={styles.retryText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const status = getOrderStatus(order.status);
  const items = order.items || [];
  const method = findPaymentMethod(order.payment_method);
  const proofUrl = resolveAssetUrl(order.payment_proof);
  const ticketCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Detail Pesanan" subtitle={order.order_code} onBack={goBack} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        {!!notice && (
          <View style={styles.noticeBox}>
            <Ionicons name="checkmark-circle-outline" size={17} color={COLORS.success} />
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        )}

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={17} color={COLORS.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={[styles.statusCard, { backgroundColor: status.bg, borderColor: `${status.color}55` }]}>
          <View style={[styles.statusIcon, { backgroundColor: `${status.color}22` }]}>
            <Ionicons name={status.icon} size={26} color={status.color} />
          </View>
          <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
          <Text style={styles.statusDesc}>{status.description}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.codeRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Kode Pesanan</Text>
              <Text style={styles.orderCode}>{order.order_code}</Text>
            </View>
            <TouchableOpacity style={styles.copyBtn} onPress={handleCopy} activeOpacity={0.8}>
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={15} color={COLORS.primary} />
              <Text style={styles.copyText}>{copied ? 'Tersalin' : 'Salin'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.mutedText}>Dibuat pada {formatDateTime(order.created_at)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Data Pemesan</Text>
          <InfoRow icon="person-outline" label="Nama" value={order.customer_name || '-'} />
          <InfoRow icon="mail-outline" label="Email" value={order.customer_email || '-'} />
          <InfoRow icon="call-outline" label="Telepon" value={order.customer_phone || '-'} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Info Konser</Text>
          <InfoRow icon="musical-notes-outline" label="Konser" value={order.event_title || '-'} />
          <InfoRow icon="calendar-outline" label="Tanggal" value={formatDateTime(order.event_date)} />
          <InfoRow icon="location-outline" label="Venue" value={`${order.venue || '-'}${order.city ? `, ${order.city}` : ''}`} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rincian Tiket</Text>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.category_name}</Text>
                <Text style={styles.itemMeta}>{item.quantity} × {formatRupiah(item.price)}</Text>
              </View>
              <Text style={styles.itemSubtotal}>{formatRupiah(item.subtotal)}</Text>
            </View>
          ))}
          <View style={styles.totalBand}>
            <Text style={styles.totalLabel}>Total ({ticketCount} tiket)</Text>
            <Text style={styles.totalValue}>{formatRupiah(order.total_amount)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pembayaran</Text>
          <InfoRow icon="wallet-outline" label="Metode" value={method?.name || order.payment_method || '-'} />
          {order.paid_at && (
            <InfoRow icon="time-outline" label="Dibayar" value={formatDateTime(order.paid_at)} />
          )}

          {proofUrl ? (
            <View style={styles.proofWrap}>
              <Text style={styles.label}>Bukti Pembayaran</Text>
              <Image source={{ uri: proofUrl }} style={styles.proofImage} resizeMode="cover" />
            </View>
          ) : (
            <Text style={styles.mutedText}>Belum ada bukti pembayaran yang diunggah.</Text>
          )}

          {order.status === 'rejected' && (
            <View style={styles.rejectBox}>
              <Text style={styles.rejectLabel}>Alasan penolakan</Text>
              <Text style={styles.rejectText}>{order.note || 'Pembayaran tidak sesuai. Hubungi admin untuk informasi lebih lanjut.'}</Text>
            </View>
          )}

          {order.note && order.status !== 'rejected' && (
            <View style={styles.noteBox}>
              <Text style={styles.label}>Catatan</Text>
              <Text style={styles.noteText}>{order.note}</Text>
            </View>
          )}
        </View>

        {order.status === 'cancelled' && (
          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={17} color={COLORS.info} />
            <Text style={styles.infoText}>Pesanan ini sudah dibatalkan dan tidak memiliki aksi lanjutan.</Text>
          </View>
        )}

        {/* Aksi sesuai status pesanan (FRD F-ORD-04) */}
        {order.status === 'pending' && (
          <View style={styles.actions}>
            <GradientButton
              title="Upload Bukti Pembayaran"
              onPress={() => navigation.navigate('UploadProof', { order })}
              icon={<Ionicons name="cloud-upload-outline" size={17} color="#fff" />}
            />
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => navigation.navigate('PaymentInstruction', { order })}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>Lihat Instruksi Pembayaran</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dangerBtn} onPress={() => setShowCancelModal(true)} activeOpacity={0.8}>
              <Text style={styles.dangerBtnText}>Batalkan Pesanan</Text>
            </TouchableOpacity>
          </View>
        )}

        {order.status === 'waiting_verification' && (
          <View style={styles.actions}>
            <View style={styles.waitingNote}>
              <Ionicons name="hourglass-outline" size={16} color={COLORS.info} />
              <Text style={styles.waitingNoteText}>
                Pembayaran sedang diverifikasi admin pada hari kerja. Tiket akan terbit otomatis setelah disetujui.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => Linking.openURL(SUPPORT.whatsappUrl)}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>Hubungi Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dangerBtn} onPress={() => setShowCancelModal(true)} activeOpacity={0.8}>
              <Text style={styles.dangerBtnText}>Batalkan Pesanan</Text>
            </TouchableOpacity>
          </View>
        )}

        {order.status === 'paid' && (
          <View style={styles.actions}>
            <GradientButton
              title="Lihat Tiket & QR"
              onPress={() => navigation.navigate('ETicket', { orderId: order.id, order })}
              icon={<Ionicons name="qr-code-outline" size={17} color="#fff" />}
            />
          </View>
        )}

        {order.status === 'rejected' && (
          <View style={styles.actions}>
            <GradientButton
              title="Upload Ulang Bukti"
              onPress={() => navigation.navigate('UploadProof', { order })}
              icon={<Ionicons name="cloud-upload-outline" size={17} color="#fff" />}
            />
          </View>
        )}
      </ScrollView>

      <Modal visible={showCancelModal} transparent animationType="fade" onRequestClose={() => setShowCancelModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Batalkan pesanan?</Text>
            <Text style={styles.modalText}>Kuota tiket akan dikembalikan. Lanjutkan?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowCancelModal(false)}
                disabled={cancelling}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={confirmCancel}
                disabled={cancelling}
                activeOpacity={0.85}
              >
                <Text style={styles.modalConfirmText}>{cancelling ? 'Memproses...' : 'Ya, Batalkan'}</Text>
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
      <Ionicons name={icon} size={14} color={COLORS.textMuted} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.md },
  stateBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: SPACING.xxl },
  stateText: { color: COLORS.textSecondary, fontSize: 12 },
  stateTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  retryBtn: { marginTop: 4, minHeight: 44, paddingHorizontal: 20, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, justifyContent: 'center' },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  noticeBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: 'rgba(52,211,153,0.1)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  noticeText: { flex: 1, color: COLORS.success, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: 'rgba(251,113,133,0.08)', borderWidth: 1, borderColor: 'rgba(251,113,133,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  errorText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 18, fontWeight: '600' },

  statusCard: {
    borderRadius: RADIUS.xl, borderWidth: 1,
    padding: SPACING.xl, alignItems: 'center', gap: 6,
  },
  statusIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statusLabel: { fontSize: FONTS.sizes.lg, fontWeight: '800' },
  statusDesc: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18 },

  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg, gap: SPACING.sm,
    ...SHADOWS.small,
  },
  cardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  label: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderCode: { color: COLORS.primary, fontSize: 16, fontWeight: '800', marginTop: 2 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, paddingHorizontal: 12,
    backgroundColor: 'rgba(124,92,255,0.08)', borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border,
  },
  copyText: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },
  mutedText: { color: COLORS.textMuted, fontSize: 12 },

  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  infoLabel: { color: COLORS.textSecondary, fontSize: 12, width: 58 },
  infoValue: { flex: 1, color: COLORS.text, fontSize: 12, fontWeight: '600', textAlign: 'right' },

  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  itemName: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  itemMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  itemSubtotal: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  totalBand: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 6, padding: SPACING.md, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(124,92,255,0.06)', borderWidth: 1, borderColor: 'rgba(124,92,255,0.14)',
  },
  totalLabel: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  totalValue: { color: COLORS.primary, fontSize: FONTS.sizes.xl, fontWeight: '800' },

  proofWrap: { marginTop: 6, gap: 6 },
  proofImage: { width: '100%', height: 180, borderRadius: RADIUS.lg, backgroundColor: COLORS.surfaceLight },
  rejectBox: {
    marginTop: 6, padding: SPACING.md, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(251,113,133,0.08)', borderWidth: 1, borderColor: 'rgba(251,113,133,0.25)',
  },
  rejectLabel: { color: COLORS.error, fontSize: 11, fontWeight: '700', marginBottom: 3 },
  rejectText: { color: COLORS.error, fontSize: 12, lineHeight: 18 },
  noteBox: {
    marginTop: 6, padding: SPACING.md, borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardLight, borderWidth: 1, borderColor: COLORS.border,
  },
  noteText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 3 },

  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    padding: SPACING.md, backgroundColor: 'rgba(61,224,255,0.08)',
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(61,224,255,0.2)',
  },
  infoText: { flex: 1, color: COLORS.info, fontSize: 12, lineHeight: 18 },

  actions: { gap: SPACING.md, marginTop: 4 },
  secondaryBtn: {
    minHeight: 48, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '700' },
  dangerBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dangerBtnText: { color: COLORS.error, fontSize: 13, fontWeight: '700' },
  waitingNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    padding: SPACING.md, backgroundColor: 'rgba(61,224,255,0.08)',
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(61,224,255,0.2)',
  },
  waitingNoteText: { flex: 1, color: COLORS.info, fontSize: 12, lineHeight: 18 },

  modalBackdrop: { flex: 1, backgroundColor: COLORS.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: {
    width: '100%', maxWidth: 340, backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl, padding: 22, borderWidth: 1, borderColor: COLORS.border,
  },
  modalTitle: { color: COLORS.text, fontSize: 17, fontWeight: '700', marginBottom: 6 },
  modalText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 20 },
  modalActions: { flexDirection: 'row', gap: 10 },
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
