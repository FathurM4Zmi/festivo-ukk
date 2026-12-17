import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import EmptyState from '../../components/EmptyState';
import { useApp } from '../../context/AppContext';
import { fetchMyOrders, getErrorMessage } from '../../api';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { ORDER_STATUS_TABS, getOrderStatus } from '../../constants/status';

/** S-10 Riwayat Pesanan — FRD F-ORD-03. */
export default function OrderHistoryScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [tab, setTab] = useState('all');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(
    async (statusKey = tab, { silent = false } = {}) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const list = await fetchMyOrders(statusKey === 'all' ? undefined : statusKey);
        setOrders(list);
        setError(null);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [tab, user]
  );

  useFocusEffect(
    useCallback(() => {
      if (user) loadOrders(tab);
    }, [loadOrders, tab, user])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders(tab, { silent: true });
    setRefreshing(false);
  };

  const selectTab = (key) => {
    setTab(key);
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.headerTitle}>Riwayat Pesanan</Text>
          <Text style={styles.headerSub}>Masuk untuk melihat pesananmu</Text>
        </View>
        <EmptyState
          icon="lock-closed-outline"
          title="Masuk untuk melihat pesanan"
          message="Login untuk memantau status pembayaran, riwayat pesanan, dan tiket digitalmu."
          actionLabel="Masuk"
          onAction={() => navigation.navigate('Login')}
          secondaryLabel="Belum punya akun? Daftar"
          onSecondary={() => navigation.navigate('Register')}
        />
      </View>
    );
  }

  const renderOrder = ({ item }) => {
    const status = getOrderStatus(item.status);
    const ticketCount = Number(item.ticket_count) || (item.items || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);
    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => navigation.navigate('OrderDetail', { orderId: item.id, order: item })}
        activeOpacity={0.9}
      >
        <View style={styles.cardTop}>
          <View style={styles.iconBox}>
            <Ionicons name="musical-notes" size={17} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.concertTitle} numberOfLines={1}>{item.event_title}</Text>
            <Text style={styles.orderCode}>{item.order_code}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bg, borderColor: `${status.color}55` }]}>
            <Ionicons name={status.icon} size={11} color={status.color} />
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.infoText}>{formatDateTime(item.event_date)}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="ticket-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.infoText}>{ticketCount} tiket</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.footerLabel}>Total Pembayaran</Text>
            <Text style={styles.footerPrice}>{formatRupiah(item.total_amount)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </View>
      </TouchableOpacity>
    );
  };

  const emptyMessage = tab === 'all'
    ? 'Yuk beli tiket konser pertamamu dan mulai koleksi momennya!'
    : `Tidak ada pesanan dengan status ${ORDER_STATUS_TABS.find((t) => t.key === tab)?.label}.`;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Riwayat Pesanan</Text>
        <Text style={styles.headerSub}>Pantau status pembayaran dan tiketmu</Text>
      </View>

      <View style={styles.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {ORDER_STATUS_TABS.map((item) => {
            const active = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => selectTab(item.key)}
                activeOpacity={0.85}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Ionicons name="cloud-offline-outline" size={16} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadOrders(tab)} style={styles.retryBtn}>
            <Text style={styles.retryText}>Coba lagi</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={orders}
        renderItem={renderOrder}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.stateText}>Memuat pesanan…</Text>
            </View>
          ) : (
            <EmptyState
              icon="ticket-outline"
              title={tab === 'all' ? 'Belum ada pesanan' : 'Tidak ada pesanan'}
              message={emptyMessage}
              actionLabel={tab === 'all' ? 'Jelajahi Konser' : 'Lihat Semua'}
              onAction={() => (tab === 'all' ? navigation.navigate('Home') : setTab('all'))}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.xl, paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { color: COLORS.text, fontSize: FONTS.sizes.xxl, fontWeight: '800', letterSpacing: -0.4 },
  headerSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },

  tabsWrap: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  tabs: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.md, gap: SPACING.sm },
  tab: {
    minHeight: 40, justifyContent: 'center',
    paddingHorizontal: 14, borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  tabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#fff', fontWeight: '700' },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    margin: SPACING.xl, marginBottom: 0,
    backgroundColor: 'rgba(251,113,133,0.08)', borderRadius: RADIUS.md, padding: SPACING.md,
  },
  errorText: { flex: 1, color: COLORS.error, fontSize: 12 },
  retryBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.sm, backgroundColor: COLORS.surface },
  retryText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },

  list: { padding: SPACING.xl, gap: SPACING.md, paddingBottom: 32 },
  stateBox: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: SPACING.xxl },
  stateText: { color: COLORS.textSecondary, fontSize: 12 },

  orderCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg, gap: SPACING.md,
    ...SHADOWS.small,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBox: {
    width: 40, height: 40, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(124,92,255,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  concertTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  orderCode: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: RADIUS.full, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  statusText: { fontSize: 10, fontWeight: '700' },
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { color: COLORS.textSecondary, fontSize: 12 },
  cardFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: SPACING.md,
  },
  footerLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
  footerPrice: { color: COLORS.primary, fontSize: 15, fontWeight: '800', marginTop: 2 },
});
