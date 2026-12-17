import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS, FONTS, SPACING } from '../constants/theme';
import { resolveAssetUrl } from '../api';
import { formatDateTime, formatRupiah } from '../utils/format';

/**
 * Kartu konser untuk katalog (FRD F-EVT-01):
 * poster, judul, tanggal, kota/venue, harga mulai, progress kuota, badge tutup/habis.
 */
export default function ConcertCard({ event, onPress }) {
  const poster = resolveAssetUrl(event.poster_url);
  const totalQuota = Number(event.total_quota) || 0;
  const totalSold = Number(event.total_sold) || 0;
  const percentSold = totalQuota > 0 ? Math.min(100, Math.round((totalSold / totalQuota) * 100)) : 0;
  const isClosed = event.sales_status === 'closed';
  const isSoldOut = Boolean(event.is_sold_out) || (totalQuota > 0 && totalSold >= totalQuota);
  const minPrice = event.min_price !== null && event.min_price !== undefined ? Number(event.min_price) : null;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.card}>
      <View style={styles.imageWrap}>
        {poster ? (
          <Image source={{ uri: poster }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imageFallback]}>
            <Ionicons name="musical-notes" size={34} color={COLORS.primaryLight} />
          </View>
        )}

        {isClosed && (
          <View style={[styles.badge, styles.badgeClosed]}>
            <Text style={styles.badgeText}>Tiket ditutup</Text>
          </View>
        )}
        {!isClosed && isSoldOut && (
          <View style={[styles.badge, styles.badgeSoldOut]}>
            <Text style={styles.badgeText}>Habis</Text>
          </View>
        )}
        {!isClosed && !isSoldOut && percentSold >= 80 && (
          <View style={[styles.badge, styles.badgeHot]}>
            <Text style={styles.badgeText}>Hampir habis</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>{event.title}</Text>

        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.meta} numberOfLines={1}>{formatDateTime(event.event_date)}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.meta} numberOfLines={1}>
            {event.venue}{event.city ? `, ${event.city}` : ''}
          </Text>
        </View>

        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percentSold}%` }]} />
          </View>
          <Text style={styles.progressText}>{totalSold}/{totalQuota} terjual</Text>
        </View>

        <View style={styles.footer}>
          <View style={{ flex: 1 }}>
            <Text style={styles.priceLabel}>Mulai</Text>
            <Text style={styles.price}>{minPrice !== null ? formatRupiah(minPrice) : '-'}</Text>
          </View>
          <View style={styles.detailBtn}>
            <Text style={styles.detailBtnText}>Lihat Detail</Text>
            <Ionicons name="chevron-forward" size={14} color="#fff" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.small,
  },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 164 },
  imageFallback: {
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  badgeClosed: { backgroundColor: 'rgba(8,6,15,0.82)' },
  badgeSoldOut: { backgroundColor: COLORS.error },
  badgeHot: { backgroundColor: 'rgba(251,191,36,0.95)' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  content: { padding: SPACING.lg },
  title: {
    color: COLORS.text,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    marginBottom: 8,
    lineHeight: 21,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  meta: { flex: 1, color: COLORS.textSecondary, fontSize: 12 },
  progressWrap: { marginTop: 8, marginBottom: 4 },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: COLORS.primary },
  progressText: { color: COLORS.textMuted, fontSize: 10, marginTop: 4 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  priceLabel: { color: COLORS.textMuted, fontSize: 10 },
  price: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '800', letterSpacing: -0.2 },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  detailBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
