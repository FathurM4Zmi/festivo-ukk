import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import ScreenHeader from '../../components/ScreenHeader';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { MAX_QTY_PER_CLASS } from '../../utils/validation';
import { track } from '../../utils/analytics';

/** S-06 Pilih Tiket — FRD F-ORD-01 langkah 1-2. */
export default function TicketSelectScreen({ route, navigation }) {
  const { event } = route.params;
  const insets = useSafeAreaInsets();
  const [qtyMap, setQtyMap] = useState({});
  const [hint, setHint] = useState(null);

  const categories = useMemo(() => event.categories || [], [event]);

  const totalQty = useMemo(
    () => Object.values(qtyMap).reduce((sum, qty) => sum + qty, 0),
    [qtyMap]
  );
  const totalAmount = useMemo(
    () => categories.reduce((sum, cat) => sum + (Number(cat.price) || 0) * (qtyMap[cat.id] || 0), 0),
    [categories, qtyMap]
  );

  const changeQty = (cat, delta) => {
    const current = qtyMap[cat.id] || 0;
    const remaining = Number(cat.remaining) || 0;
    const next = current + delta;

    if (delta > 0 && next > MAX_QTY_PER_CLASS) {
      setHint('Maksimal 10 tiket per kelas');
      return;
    }
    if (delta > 0 && next > remaining) {
      setHint(`Kuota kelas ${cat.name} tidak mencukupi. Tersisa ${remaining} tiket.`);
      return;
    }
    if (next < 0) return;

    setHint(null);
    setQtyMap((prev) => ({ ...prev, [cat.id]: next }));
    if (delta > 0) {
      track('select_ticket', { event_id: event.id, ticket_category_id: cat.id, quantity: next });
    }
  };

  const handleNext = () => {
    if (totalQty <= 0) return;
    const items = categories
      .filter((cat) => (qtyMap[cat.id] || 0) > 0)
      .map((cat) => ({
        ticket_category_id: cat.id,
        quantity: qtyMap[cat.id],
        name: cat.name,
        price: Number(cat.price) || 0,
      }));
    navigation.navigate('Checkout', { event, items });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Pilih Tiket"
        subtitle={`${event.title} • ${formatDateTime(event.event_date)}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
      >
        <View style={styles.eventCard}>
          <Text style={styles.eventTitle} numberOfLines={2}>{event.title}</Text>
          <Text style={styles.eventMeta}>{formatDateTime(event.event_date)}</Text>
          <Text style={styles.eventMeta}>{event.venue}{event.city ? `, ${event.city}` : ''}</Text>
        </View>

        <Text style={styles.sectionTitle}>Pilih Kelas & Jumlah</Text>
        <Text style={styles.sectionSub}>Maksimal 10 tiket per kelas dalam satu pesanan.</Text>

        {categories.map((cat) => {
          const remaining = Number(cat.remaining) || 0;
          const soldOut = remaining <= 0;
          const qty = qtyMap[cat.id] || 0;
          const maxAllowed = Math.min(MAX_QTY_PER_CLASS, remaining);
          return (
            <View key={cat.id} style={[styles.classCard, soldOut && styles.classCardDisabled]}>
              <View style={styles.classTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.className}>{cat.name}</Text>
                  <Text style={styles.classPrice}>{formatRupiah(cat.price)}</Text>
                  <Text style={[styles.classRemaining, soldOut && { color: COLORS.error }]}>
                    {soldOut ? 'Habis' : `Tersisa ${remaining} tiket`}
                  </Text>
                </View>

                {soldOut ? (
                  <View style={styles.habisBadge}>
                    <Text style={styles.habisText}>Habis</Text>
                  </View>
                ) : (
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={[styles.stepBtn, qty === 0 && styles.stepBtnDisabled]}
                      onPress={() => changeQty(cat, -1)}
                      disabled={qty === 0}
                      accessibilityLabel={`Kurangi tiket ${cat.name}`}
                    >
                      <Ionicons name="remove" size={20} color={qty === 0 ? COLORS.textMuted : COLORS.primary} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{qty}</Text>
                    <TouchableOpacity
                      style={[styles.stepBtn, qty >= maxAllowed && styles.stepBtnDisabled]}
                      onPress={() => changeQty(cat, 1)}
                      disabled={qty >= maxAllowed}
                      accessibilityLabel={`Tambah tiket ${cat.name}`}
                    >
                      <Ionicons name="add" size={20} color={qty >= maxAllowed ? COLORS.textMuted : COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              {!!cat.description && <Text style={styles.classDesc}>{cat.description}</Text>}
              {qty > 0 && (
                <View style={styles.subtotalRow}>
                  <Text style={styles.subtotalLabel}>{qty} × {formatRupiah(cat.price)}</Text>
                  <Text style={styles.subtotalValue}>{formatRupiah(qty * Number(cat.price))}</Text>
                </View>
              )}
            </View>
          );
        })}

        {!!hint && (
          <View style={styles.hintBox}>
            <Ionicons name="information-circle-outline" size={16} color={COLORS.warning} />
            <Text style={styles.hintText}>{hint}</Text>
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.totalRow}>
          <View>
            <Text style={styles.totalLabel}>Total ({totalQty} tiket)</Text>
            <Text style={styles.totalValue}>{formatRupiah(totalAmount)}</Text>
          </View>
          <GradientButton
            title="Lanjut ke Checkout"
            onPress={handleNext}
            disabled={totalQty <= 0}
            style={{ minWidth: 180 }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.md },
  eventCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  eventTitle: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700', lineHeight: 22 },
  eventMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
  sectionTitle: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700', marginTop: SPACING.sm },
  sectionSub: { color: COLORS.textMuted, fontSize: 12, marginTop: -6 },

  classCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
  },
  classCardDisabled: { opacity: 0.6 },
  classTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  className: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  classPrice: { color: COLORS.primary, fontSize: 15, fontWeight: '800', marginTop: 4 },
  classRemaining: { color: COLORS.accent, fontSize: 11, fontWeight: '600', marginTop: 4 },
  classDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 10 },
  habisBadge: { backgroundColor: COLORS.error, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 5 },
  habisText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 44, height: 44, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.cardLight,
    alignItems: 'center', justifyContent: 'center',
  },
  stepBtnDisabled: { opacity: 0.45 },
  qtyText: { minWidth: 32, textAlign: 'center', color: COLORS.text, fontSize: 16, fontWeight: '800' },

  subtotalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.borderLight,
  },
  subtotalLabel: { color: COLORS.textSecondary, fontSize: 12 },
  subtotalValue: { color: COLORS.text, fontSize: 13, fontWeight: '700' },

  hintBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(251,191,36,0.1)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  hintText: { flex: 1, color: COLORS.warning, fontSize: 12, fontWeight: '600' },

  footer: {
    paddingHorizontal: SPACING.xl, paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  totalLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  totalValue: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
});
