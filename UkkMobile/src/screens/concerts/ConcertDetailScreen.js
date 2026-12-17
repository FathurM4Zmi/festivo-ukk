import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import { useApp } from '../../context/AppContext';
import { fetchEventDetail, fetchEventStats, resolveAssetUrl, getErrorMessage } from '../../api';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { track } from '../../utils/analytics';

/** S-05 Detail Konser — FRD F-EVT-02. */
export default function ConcertDetailScreen({ route, navigation }) {
  const { eventId, preview } = route.params || {};
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const data = await fetchEventDetail(eventId);
        setEvent(data);
        setError(null);
        setNotFound(false);
        track('view_event', { event_id: data.id, title: data.title });
        // Statistik live bersifat opsional; kegagalannya tidak menggagalkan halaman.
        fetchEventStats(eventId).then(setStats).catch(() => {});
      } catch (err) {
        if (err?.status === 404) {
          setNotFound(true);
          setError('Konser tidak ditemukan');
        } else {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [eventId]
  );

  useFocusEffect(
    useCallback(() => {
      loadDetail();
    }, [loadDetail])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDetail({ silent: true });
    setRefreshing(false);
  };

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs');
  };

  const handleOrder = () => {
    if (!event) return;
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('TicketSelect', { event });
  };

  if (notFound) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={44} color={COLORS.textMuted} />
          <Text style={styles.notFoundTitle}>Konser tidak ditemukan</Text>
          <Text style={styles.notFoundText}>Konser mungkin sudah tidak tersedia atau belum dipublikasikan.</Text>
          <TouchableOpacity style={styles.backLinkBtn} onPress={goBack} activeOpacity={0.85}>
            <Text style={styles.backLinkText}>Kembali</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading && !event) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={goBack} style={styles.navBtn} accessibilityLabel="Kembali">
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.navTitle} numberOfLines={1}>{preview?.title || 'Detail Konser'}</Text>
          <View style={styles.navBtnPlaceholder} />
        </View>
        <View style={styles.centerBox}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat detail konser…</Text>
        </View>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={goBack} style={styles.navBtn} accessibilityLabel="Kembali">
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.navTitle} numberOfLines={1}>Detail Konser</Text>
          <View style={styles.navBtnPlaceholder} />
        </View>
        <View style={styles.centerBox}>
          <Ionicons name="cloud-offline-outline" size={40} color={COLORS.error} />
          <Text style={styles.notFoundTitle}>Gagal memuat konser</Text>
          <Text style={styles.notFoundText}>{error}</Text>
          <TouchableOpacity style={styles.backLinkBtn} onPress={() => loadDetail()} activeOpacity={0.85}>
            <Text style={styles.backLinkText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const poster = resolveAssetUrl(event.poster_url);
  const categories = event.categories || [];
  const artists = event.artists || [];
  const statsById = new Map((stats?.categories || []).map((item) => [Number(item.id), item]));
  const isClosed = event.sales_status === 'closed';
  const anyAvailable = categories.some((cat) => Number(cat.remaining) > 0);
  const soldOut = !anyAvailable || Boolean(event.is_sold_out);
  const percentSold = Number(event.percent_sold) || 0;

  let ctaLabel = 'Pesan Tiket';
  let ctaDisabled = false;
  if (isClosed) {
    ctaLabel = 'Penjualan Ditutup';
    ctaDisabled = true;
  } else if (soldOut) {
    ctaLabel = 'Tiket Habis';
    ctaDisabled = true;
  }

  return (
    <View style={styles.container}>
      <View style={[styles.navBar, { paddingTop: insets.top + 6 }]}>
        <TouchableOpacity onPress={goBack} style={styles.navBtn} accessibilityLabel="Kembali">
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>Detail Konser</Text>
        <View style={styles.navBtnPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        <View style={styles.bannerWrap}>
          {poster ? (
            <Image source={{ uri: poster }} style={styles.banner} resizeMode="cover" />
          ) : (
            <View style={[styles.banner, styles.bannerFallback]}>
              <Ionicons name="musical-notes" size={54} color={COLORS.primaryLight} />
            </View>
          )}
          <LinearGradient
            colors={['rgba(8,6,15,0.05)', 'rgba(8,6,15,0.35)', 'rgba(8,6,15,0.78)']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.bannerContent}>
            {isClosed && (
              <View style={[styles.bannerBadge, { backgroundColor: COLORS.error }]}>
                <Text style={styles.bannerBadgeText}>Penjualan ditutup</Text>
              </View>
            )}
            <Text style={styles.bannerTitle} numberOfLines={3}>{event.title}</Text>
            <Text style={styles.bannerMeta}>{formatDateTime(event.event_date)}</Text>
          </View>
        </View>

        {!!error && (
          <View style={styles.inlineError}>
            <Ionicons name="cloud-offline-outline" size={16} color={COLORS.error} />
            <Text style={styles.inlineErrorText}>{error}</Text>
          </View>
        )}

        <View style={styles.body}>
          {isClosed && (
            <View style={styles.closedBanner}>
              <Ionicons name="lock-closed-outline" size={17} color={COLORS.error} />
              <Text style={styles.closedBannerText}>Penjualan tiket ditutup</Text>
            </View>
          )}

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}><Ionicons name="calendar-outline" size={17} color={COLORS.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Tanggal & Waktu</Text>
                <Text style={styles.infoValue}>{formatDateTime(event.event_date)}</Text>
              </View>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}><Ionicons name="location-outline" size={17} color={COLORS.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Venue</Text>
                <Text style={styles.infoValue}>{event.venue}{event.city ? `, ${event.city}` : ''}</Text>
              </View>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}><Ionicons name="trending-up-outline" size={17} color={COLORS.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Kuota Terjual</Text>
                <Text style={styles.infoValue}>
                  {event.total_sold}/{event.total_quota} tiket ({percentSold}%)
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tentang Konser</Text>
            <Text style={styles.description}>
              {event.description || 'Detail konser akan segera diumumkan.'}
            </Text>
          </View>

          {artists.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Line-up Artis</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.artistList}>
                {artists.map((artist) => {
                  const photo = resolveAssetUrl(artist.photo_url);
                  return (
                    <View key={artist.id} style={styles.artistCard}>
                      {photo ? (
                        <Image source={{ uri: photo }} style={styles.artistPhoto} resizeMode="cover" />
                      ) : (
                        <View style={[styles.artistPhoto, styles.artistPhotoFallback]}>
                          <Ionicons name="mic-outline" size={24} color={COLORS.primary} />
                        </View>
                      )}
                      <Text style={styles.artistName} numberOfLines={1}>{artist.name}</Text>
                      {!!artist.genre && <Text style={styles.artistGenre} numberOfLines={1}>{artist.genre}</Text>}
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kelas Tiket</Text>
            {categories.length === 0 && (
              <Text style={styles.description}>Belum ada kelas tiket untuk konser ini.</Text>
            )}
            {categories.map((cat) => {
              const remaining = Number(cat.remaining) || 0;
              const soldOutClass = remaining <= 0;
              const percent = Number(cat.percent_sold) || 0;
              const live = statsById.get(Number(cat.id));
              return (
                <View key={cat.id} style={[styles.classCard, soldOutClass && styles.classCardSoldOut]}>
                  <View style={styles.classHeader}>
                    <Text style={styles.className}>{cat.name}</Text>
                    {soldOutClass ? (
                      <View style={styles.habisBadge}>
                        <Text style={styles.habisText}>Habis</Text>
                      </View>
                    ) : (
                      <Text style={styles.classRemaining}>Tersisa {remaining} tiket</Text>
                    )}
                  </View>
                  {!!cat.description && <Text style={styles.classDesc}>{cat.description}</Text>}
                  <View style={styles.classProgressRow}>
                    <View style={styles.classProgressTrack}>
                      <View style={[styles.classProgressFill, { width: `${Math.min(percent, 100)}%` }]} />
                    </View>
                    <Text style={styles.classPercent}>{percent}%</Text>
                  </View>
                  {live && !soldOutClass && live.days_left !== null && live.days_left !== undefined && (
                    <Text style={styles.classEstimate}>Perkiraan habis dalam ±{live.days_left} hari</Text>
                  )}
                  <Text style={styles.classPrice}>{formatRupiah(cat.price)}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {isClosed && (
          <Text style={styles.footerNote}>Penjualan tiket untuk konser ini sudah ditutup.</Text>
        )}
        <GradientButton
          title={ctaLabel}
          onPress={handleOrder}
          disabled={ctaDisabled}
          icon={<Ionicons name="ticket-outline" size={17} color="#fff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  navBar: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: SPACING.xl, paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderBottomColor: COLORS.borderLight,
  },
  navBtn: {
    width: 44, height: 44, borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  navBtnPlaceholder: { width: 44, height: 44 },
  navTitle: { flex: 1, color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700', textAlign: 'center' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl, gap: 10 },
  loadingText: { color: COLORS.textSecondary, fontSize: 12 },
  notFoundTitle: { color: COLORS.text, fontSize: FONTS.sizes.xl, fontWeight: '700', textAlign: 'center' },
  notFoundText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  backLinkBtn: {
    marginTop: 8, minHeight: 44, paddingHorizontal: 24,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    alignItems: 'center', justifyContent: 'center',
  },
  backLinkText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  bannerWrap: { height: 280, backgroundColor: COLORS.text },
  banner: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  bannerFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceLight },
  bannerContent: { position: 'absolute', left: SPACING.xl, right: SPACING.xl, bottom: SPACING.xl },
  bannerBadge: { alignSelf: 'flex-start', borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 },
  bannerBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  bannerTitle: { color: '#fff', fontSize: 24, fontWeight: '800', lineHeight: 29, letterSpacing: -0.4 },
  bannerMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 6, fontWeight: '600' },

  inlineError: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: SPACING.xl, marginTop: SPACING.md,
    backgroundColor: 'rgba(251,113,133,0.08)', borderRadius: RADIUS.md, padding: SPACING.md,
  },
  inlineErrorText: { flex: 1, color: COLORS.error, fontSize: 12 },

  body: { padding: SPACING.xl, gap: SPACING.lg },
  closedBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(251,113,133,0.1)',
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
  },
  closedBannerText: { color: COLORS.error, fontSize: 13, fontWeight: '700' },

  infoCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoIcon: {
    width: 38, height: 38, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(124,92,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  infoLabel: { color: COLORS.textMuted, fontSize: 11 },
  infoValue: { color: COLORS.text, fontSize: 13, fontWeight: '600', marginTop: 2 },
  infoDivider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: SPACING.md },

  section: { gap: 10 },
  sectionTitle: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  description: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },

  artistList: { gap: SPACING.md, paddingRight: SPACING.md },
  artistCard: { width: 108 },
  artistPhoto: { width: 108, height: 108, borderRadius: RADIUS.lg, backgroundColor: COLORS.surfaceLight },
  artistPhotoFallback: { alignItems: 'center', justifyContent: 'center' },
  artistName: { color: COLORS.text, fontSize: 12, fontWeight: '700', marginTop: 6 },
  artistGenre: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },

  classCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
  },
  classCardSoldOut: { opacity: 0.65 },
  classHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  className: { color: COLORS.text, fontSize: 15, fontWeight: '700', flex: 1 },
  classRemaining: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
  habisBadge: { backgroundColor: COLORS.error, borderRadius: RADIUS.sm, paddingHorizontal: 9, paddingVertical: 3 },
  habisText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  classDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 6 },
  classProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  classProgressTrack: { flex: 1, height: 5, borderRadius: 3, backgroundColor: COLORS.borderLight, overflow: 'hidden' },
  classProgressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  classPercent: { color: COLORS.textMuted, fontSize: 10, width: 34, textAlign: 'right' },
  classEstimate: { color: COLORS.warning, fontSize: 11, marginTop: 6, fontWeight: '600' },
  classPrice: { color: COLORS.primary, fontSize: 17, fontWeight: '800', marginTop: 10 },

  footer: {
    paddingHorizontal: SPACING.xl, paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    gap: 8,
  },
  footerNote: { color: COLORS.error, fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
