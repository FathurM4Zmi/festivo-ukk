import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import QRCodeDisplay from '../../components/QRCodeDisplay';
import ScreenHeader from '../../components/ScreenHeader';
import { useApp } from '../../context/AppContext';
import { fetchOrderDetail, fetchOrderTickets, getErrorMessage } from '../../api';
import { cacheGet, cacheSet, CACHE_KEYS } from '../../utils/storage';
import { formatDateTime } from '../../utils/format';
import { track } from '../../utils/analytics';

/** S-12 Tiket & QR — FRD F-TIX-01. */
export default function ETicketScreen({ route, navigation }) {
  const { orderId, order: initialOrder } = route.params || {};
  const insets = useSafeAreaInsets();
  const { online } = useApp();
  const [order, setOrder] = useState(initialOrder || null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [offlineNotice, setOfflineNotice] = useState(false);
  const [failedImages, setFailedImages] = useState({});
  const trackedRef = useRef(false);

  const loadTickets = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const [detail, list] = await Promise.all([
          fetchOrderDetail(orderId).catch(() => null),
          fetchOrderTickets(orderId),
        ]);
        const nextOrder = detail || order;
        if (detail) setOrder(detail);
        setTickets(list);
        setError(null);
        setOfflineNotice(false);
        await cacheSet(CACHE_KEYS.tickets(orderId), { order: nextOrder, tickets: list, saved_at: Date.now() });
        if (!trackedRef.current) {
          trackedRef.current = true;
          track('view_ticket', { order_id: orderId, ticket_count: list.length });
        }
      } catch (err) {
        if (err?.status === 422) {
          setError(err.message || 'Tiket hanya tersedia setelah pembayaran diverifikasi admin.');
          setTickets([]);
        } else {
          const cached = await cacheGet(CACHE_KEYS.tickets(orderId));
          if (cached?.tickets?.length) {
            // Mode offline: tiket lunas tetap bisa dibuka dari cache lokal.
            setTickets(cached.tickets);
            if (cached.order) setOrder(cached.order);
            setError(null);
            setOfflineNotice(true);
            if (!trackedRef.current) {
              trackedRef.current = true;
              track('view_ticket', { order_id: orderId, ticket_count: cached.tickets.length, cached: true });
            }
          } else {
            setError(getErrorMessage(err));
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [orderId, order]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      // Tampilkan cache lebih dulu agar tiket langsung terbuka.
      const cached = await cacheGet(CACHE_KEYS.tickets(orderId));
      if (active && cached?.tickets?.length) {
        setTickets(cached.tickets);
        if (cached.order) setOrder(cached.order);
        setLoading(false);
      }
      if (active) await loadTickets({ silent: Boolean(cached?.tickets?.length) });
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- muat sekali per orderId
  }, [orderId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTickets({ silent: true });
    setRefreshing(false);
  };

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Orders' });
  };

  if (loading && tickets.length === 0) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Tiket Digital" subtitle={order?.order_code} onBack={goBack} />
        <View style={styles.stateBox}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.stateText}>Memuat tiket…</Text>
        </View>
      </View>
    );
  }

  if (error && tickets.length === 0) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Tiket Digital" subtitle={order?.order_code} onBack={goBack} />
        <View style={styles.stateBox}>
          <Ionicons name="ticket-outline" size={44} color={COLORS.textMuted} />
          <Text style={styles.errorTitle}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadTickets()}>
            <Text style={styles.retryText}>Coba Lagi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.replace('OrderDetail', { orderId })}
            activeOpacity={0.85}
          >
            <Text style={styles.secondaryBtnText}>Kembali ke Detail Pesanan</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Tiket Digital"
        subtitle={`${tickets.length} tiket • ${order?.order_code || ''}`}
        onBack={goBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        {offlineNotice && (
          <View style={styles.offlineBox}>
            <Ionicons name="cloud-offline-outline" size={16} color={COLORS.warning} />
            <Text style={styles.offlineText}>
              {online ? 'Menampilkan tiket dari cache.' : 'Kamu sedang offline. Menampilkan tiket dari cache.'}
            </Text>
          </View>
        )}

        {tickets.map((ticket) => {
          const used = ticket.status === 'used';
          const showImage = ticket.qr_image && !failedImages[ticket.id];
          const qrValue = ticket.qr_payload || ticket.ticket_code;
          return (
            <View key={ticket.id} style={styles.ticket}>
              <View style={styles.ticketHeader}>
                <LinearGradient colors={COLORS.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                <View style={styles.ticketHeaderTop}>
                  <Text style={styles.ticketBrand}>FESTIVO · E-TICKET</Text>
                  <View style={styles.classBadge}>
                    <Text style={styles.classBadgeText}>{ticket.category_name}</Text>
                  </View>
                </View>
                <Text style={styles.ticketTitle} numberOfLines={2}>{order?.event_title || '-'}</Text>
                <Text style={styles.ticketMeta}>{formatDateTime(order?.event_date)}</Text>
                <Text style={styles.ticketMeta} numberOfLines={1}>
                  {order?.venue}{order?.city ? `, ${order.city}` : ''}
                </Text>
              </View>

              <View style={styles.ticketBody}>
                <View style={styles.perfRow}>
                  <View style={styles.perfCircleLeft} />
                  <View style={styles.perfDash} />
                  <View style={styles.perfCircleRight} />
                </View>

                <Text style={styles.ticketCodeLabel}>KODE TIKET</Text>
                <Text style={styles.ticketCode}>{ticket.ticket_code}</Text>

                <View style={styles.qrWrap}>
                  <View style={styles.qrBox}>
                    {showImage ? (
                      <Image
                        source={{ uri: ticket.qr_image }}
                        style={[styles.qrImage, used && styles.qrUsed]}
                        resizeMode="contain"
                        onError={() => setFailedImages((prev) => ({ ...prev, [ticket.id]: true }))}
                      />
                    ) : (
                      <View style={used && styles.qrUsed}>
                        <QRCodeDisplay value={qrValue} size={200} />
                      </View>
                    )}
                    {used && (
                      <View style={styles.usedOverlay}>
                        <Text style={styles.usedOverlayText}>Sudah digunakan</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.qrHint}>
                    {used ? 'Tiket ini sudah dipakai di pintu masuk.' : 'Tunjukkan QR ini ke petugas di pintu masuk.'}
                  </Text>
                  <Text style={styles.qrFallback}>Kode manual: {ticket.ticket_code}</Text>
                </View>

                <View style={styles.ticketFooter}>
                  <Ionicons name="information-circle-outline" size={14} color={COLORS.textMuted} />
                  <Text style={styles.ticketFooterText}>Berlaku untuk 1x masuk. Jangan bagikan QR kepada orang lain.</Text>
                </View>
              </View>
            </View>
          );
        })}

        {tickets.length === 0 && (
          <View style={styles.stateBox}>
            <Ionicons name="ticket-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.stateText}>Belum ada tiket untuk pesanan ini.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.lg },
  stateBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: SPACING.xxl },
  stateText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },
  errorTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', textAlign: 'center', lineHeight: 21 },
  retryBtn: {
    minHeight: 46, paddingHorizontal: 24, backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center',
  },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 46, paddingHorizontal: 20, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },

  offlineBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(251,191,36,0.1)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  offlineText: { flex: 1, color: COLORS.warning, fontSize: 12, fontWeight: '600' },

  ticket: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xxl,
    overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border,
    ...SHADOWS.medium,
  },
  ticketHeader: { padding: SPACING.xl, overflow: 'hidden' },
  ticketHeaderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  ticketBrand: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  classBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  classBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  ticketTitle: { color: '#fff', fontSize: FONTS.sizes.xl, fontWeight: '800', lineHeight: 24 },
  ticketMeta: { color: 'rgba(255,255,255,0.88)', fontSize: 12, marginTop: 4 },

  ticketBody: { padding: SPACING.xl, alignItems: 'center' },
  perfRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginBottom: SPACING.lg },
  perfCircleLeft: { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.background, marginLeft: -SPACING.xl - 10 },
  perfCircleRight: { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.background, marginRight: -SPACING.xl - 10 },
  perfDash: { flex: 1, height: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: COLORS.border, marginHorizontal: 8 },

  ticketCodeLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  ticketCode: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginTop: 3, letterSpacing: 0.5, textAlign: 'center' },

  qrWrap: { alignItems: 'center', marginTop: SPACING.lg },
  qrBox: {
    padding: 14, backgroundColor: '#fff', borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center',
  },
  qrImage: { width: 200, height: 200 },
  qrUsed: { opacity: 0.3 },
  usedOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  usedOverlayText: {
    color: COLORS.error, fontSize: 13, fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.sm,
  },
  qrHint: { color: COLORS.textSecondary, fontSize: 12, marginTop: 10, textAlign: 'center' },
  qrFallback: { color: COLORS.textMuted, fontSize: 11, marginTop: 4 },

  ticketFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'stretch', justifyContent: 'center',
    borderTopWidth: 1, borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.md, marginTop: SPACING.lg,
  },
  ticketFooterText: { color: COLORS.textMuted, fontSize: 10.5, flexShrink: 1 },
});
