import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import ScreenHeader from '../../components/ScreenHeader';
import { useApp } from '../../context/AppContext';
import { createOrder, getErrorMessage } from '../../api';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { MAX_NOTE_LENGTH, validateNote } from '../../utils/validation';
import { PAYMENT_METHODS, DEFAULT_PAYMENT_METHOD } from '../../data/paymentChannels';
import { track } from '../../utils/analytics';

/** S-07 Checkout — FRD F-ORD-01. */
export default function CheckoutScreen({ route, navigation }) {
  const { event, items } = route.params;
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [paymentMethod, setPaymentMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);

  const totalQty = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const totalLocal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const grouped = useMemo(() => {
    const map = new Map();
    PAYMENT_METHODS.forEach((method) => {
      const list = map.get(method.group) || [];
      list.push(method);
      map.set(method.group, list);
    });
    return [...map.entries()].map(([group, list]) => ({ group, items: list }));
  }, []);

  const handleSubmit = async () => {
    if (loading) return; // cegah double submit
    setGlobalError(null);

    const noteError = validateNote(note);
    if (noteError) {
      setErrors({ note: noteError });
      return;
    }
    setErrors({});

    setLoading(true);
    try {
      const order = await createOrder({
        eventId: event.id,
        items: items.map((item) => ({
          ticket_category_id: item.ticket_category_id,
          quantity: item.quantity,
        })),
        paymentMethod,
        note: note.trim() || undefined,
      });
      track('create_order', { event_id: event.id, order_id: order.id, total: order.total_amount });
      navigation.replace('PaymentInstruction', { order });
    } catch (err) {
      if (err?.errors) {
        setErrors(err.errors);
        setGlobalError(err.message || 'Data yang dikirim belum valid.');
      } else {
        setGlobalError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Checkout" subtitle="Konfirmasi pesananmu" onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
        keyboardShouldPersistTaps="handled"
      >
        {!!globalError && (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
            <Text style={styles.errorBannerText}>{globalError}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ringkasan Pesanan</Text>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <Text style={styles.eventMeta}>{formatDateTime(event.event_date)}</Text>
          <Text style={styles.eventMeta}>{event.venue}{event.city ? `, ${event.city}` : ''}</Text>

          <View style={styles.divider} />

          {items.map((item) => (
            <View key={item.ticket_category_id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>{item.quantity} × {formatRupiah(item.price)}</Text>
              </View>
              <Text style={styles.itemSubtotal}>{formatRupiah(item.quantity * item.price)}</Text>
            </View>
          ))}

          <View style={styles.totalBand}>
            <Text style={styles.totalLabel}>Total Pembayaran ({totalQty} tiket)</Text>
            <Text style={styles.totalValue}>{formatRupiah(totalLocal)}</Text>
          </View>
          <Text style={styles.totalNote}>Total final akan dikonfirmasi server setelah pesanan dibuat.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Data Pemesan</Text>
          <View style={styles.buyerRow}>
            <Ionicons name="person-outline" size={15} color={COLORS.textMuted} />
            <Text style={styles.buyerLabel}>Nama</Text>
            <Text style={styles.buyerValue}>{user?.name || '-'}</Text>
          </View>
          <View style={styles.buyerRow}>
            <Ionicons name="mail-outline" size={15} color={COLORS.textMuted} />
            <Text style={styles.buyerLabel}>Email</Text>
            <Text style={styles.buyerValue}>{user?.email || '-'}</Text>
          </View>
          {!!user?.phone && (
            <View style={styles.buyerRow}>
              <Ionicons name="call-outline" size={15} color={COLORS.textMuted} />
              <Text style={styles.buyerLabel}>Telepon</Text>
              <Text style={styles.buyerValue}>{user.phone}</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Metode Pembayaran</Text>
          <Text style={styles.cardSub}>Pembayaran dilakukan manual dengan transfer bank atau QRIS, lalu unggah bukti pembayaran.</Text>
          {grouped.map((section) => (
            <View key={section.group}>
              <Text style={styles.groupLabel}>{section.group}</Text>
              {section.items.map((method) => {
                const active = paymentMethod === method.id;
                return (
                  <TouchableOpacity
                    key={method.id}
                    onPress={() => setPaymentMethod(method.id)}
                    style={[styles.methodRow, active && styles.methodRowActive]}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <View style={[styles.mark, { backgroundColor: method.color }]}>
                      <Text style={styles.markText}>{method.mark}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.methodName, active && { color: COLORS.primary }]}>{method.name}</Text>
                      <Text style={styles.methodDesc}>{method.desc}</Text>
                    </View>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Catatan (opsional)</Text>
          <TextInput
            style={[styles.noteInput, errors.note && styles.noteInputError]}
            placeholder="Contoh: Mohon tiket dikirim via email"
            placeholderTextColor={COLORS.textMuted}
            value={note}
            onChangeText={(text) => { setNote(text); setErrors((e) => ({ ...e, note: null })); }}
            multiline
            numberOfLines={3}
            maxLength={MAX_NOTE_LENGTH + 50}
            textAlignVertical="top"
            accessibilityLabel="Catatan pesanan"
          />
          <View style={styles.noteFooter}>
            <Text style={styles.noteError}>{errors.note || ''}</Text>
            <Text style={styles.noteCount}>{note.length}/{MAX_NOTE_LENGTH}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footerMeta}>
          <Text style={styles.footerMetaLabel}>Total Pembayaran</Text>
          <Text style={styles.footerMetaValue}>{formatRupiah(totalLocal)}</Text>
        </View>
        <GradientButton
          title={loading ? 'Membuat pesanan...' : 'Buat Pesanan'}
          onPress={handleSubmit}
          loading={loading}
          icon={<Ionicons name="checkmark-circle-outline" size={17} color="#fff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.md },

  errorBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: 'rgba(251,113,133,0.08)',
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  errorBannerText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 18, fontWeight: '600' },

  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  cardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: 8 },
  cardSub: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: 6 },

  eventTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  eventMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 3 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: SPACING.md },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  itemName: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  itemMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  itemSubtotal: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  totalBand: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: SPACING.sm, padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(124,92,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(124,92,255,0.14)',
  },
  totalLabel: { color: COLORS.text, fontSize: 12, fontWeight: '600', flex: 1 },
  totalValue: { color: COLORS.primary, fontSize: FONTS.sizes.xl, fontWeight: '800' },
  totalNote: { color: COLORS.textMuted, fontSize: 10, marginTop: 6 },

  buyerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 8 },
  buyerLabel: { color: COLORS.textSecondary, fontSize: 12, width: 60 },
  buyerValue: { flex: 1, color: COLORS.text, fontSize: 12, fontWeight: '600', textAlign: 'right' },

  groupLabel: {
    color: COLORS.textMuted, fontSize: 10, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 0.7,
    marginTop: SPACING.md, marginBottom: 2,
  },
  methodRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight,
  },
  methodRowActive: { backgroundColor: 'rgba(124,92,255,0.05)' },
  mark: { width: 40, height: 28, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  methodName: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  methodDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  radio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.hairlineStrong,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },

  noteInput: {
    minHeight: 90, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: RADIUS.md, backgroundColor: COLORS.cardLight,
    padding: SPACING.md, color: COLORS.text, fontSize: 13,
  },
  noteInputError: { borderColor: COLORS.error },
  noteFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  noteError: { color: COLORS.error, fontSize: 11, flex: 1 },
  noteCount: { color: COLORS.textMuted, fontSize: 11 },

  footer: {
    paddingHorizontal: SPACING.xl, paddingTop: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  footerMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 9 },
  footerMetaLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  footerMetaValue: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '800' },
});
