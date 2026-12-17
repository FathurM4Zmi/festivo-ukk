import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList,
  RefreshControl, ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import ConcertCard from '../../components/ConcertCard';
import EmptyState from '../../components/EmptyState';
import { useApp } from '../../context/AppContext';
import { fetchEvents, getErrorMessage } from '../../api';

/** S-04 Home / Katalog — FRD F-EVT-01. */
export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState(null);
  const [events, setEvents] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const requestSeq = useRef(0);

  // Debounce pencarian 400 ms (FRD F-EVT-01).
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadEvents = useCallback(
    async ({ silent = false } = {}) => {
      const seq = ++requestSeq.current;
      if (!silent) setLoading(true);
      try {
        const list = await fetchEvents({ search, city });
        if (seq !== requestSeq.current) return;
        setEvents(list);
        setError(null);
        if (!search && !city) {
          const unique = [...new Set(list.map((item) => item.city).filter(Boolean))].sort((a, b) => a.localeCompare(b));
          setCities(unique);
        }
      } catch (err) {
        if (seq !== requestSeq.current) return;
        // Pertahankan data lama jika ada (FRD F-EVT-01 alur alternatif).
        setError(getErrorMessage(err));
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [search, city]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ambil katalog dari API saat filter berubah
    loadEvents();
  }, [loadEvents]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvents({ silent: true });
    setRefreshing(false);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCity(null);
  };

  const hasFilter = Boolean(search || city);
  const firstName = user?.name ? user.name.split(' ')[0] : null;

  const header = (
    <View>
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <View style={styles.brandGroup}>
          <Image source={require('../../../assets/logo.png')} style={styles.brandMark} resizeMode="contain" />
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting} numberOfLines={1}>
              {firstName ? `Hai, ${firstName}` : 'Temukan konser berikutnya'}
            </Text>
          </View>
        </View>

        {user ? (
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.8}
            accessibilityLabel="Buka profil"
          >
            <Text style={styles.avatarText}>
              {user.name?.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'U'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.authButtons}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Register')}
              activeOpacity={0.7}
              style={styles.registerMini}
            >
              <Text style={styles.registerMiniText}>Daftar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.loginBtn}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.85}
            >
              <Text style={styles.loginBtnText}>Masuk</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari nama konser atau venue"
            placeholderTextColor={COLORS.textMuted}
            value={searchInput}
            onChangeText={setSearchInput}
            returnKeyType="search"
            accessibilityLabel="Cari konser"
          />
          {searchInput.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchInput('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Hapus pencarian"
            >
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {cities.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cityList}
        >
          <TouchableOpacity
            style={[styles.cityChip, !city && styles.cityChipActive]}
            onPress={() => setCity(null)}
            activeOpacity={0.85}
          >
            <Text style={[styles.cityChipText, !city && styles.cityChipTextActive]}>Semua kota</Text>
          </TouchableOpacity>
          {cities.map((item) => {
            const active = city === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.cityChip, active && styles.cityChipActive]}
                onPress={() => setCity(active ? null : item)}
                activeOpacity={0.85}
              >
                <Text style={[styles.cityChipText, active && styles.cityChipTextActive]}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{hasFilter ? 'Hasil Pencarian' : 'Konser Mendatang'}</Text>
        <Text style={styles.countText}>{events.length} konser</Text>
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Ionicons name="cloud-offline-outline" size={18} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadEvents()} style={styles.retryBtn} activeOpacity={0.8}>
            <Text style={styles.retryText}>Coba lagi</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ConcertCard
            event={item}
            onPress={() => navigation.navigate('ConcertDetail', { eventId: item.id, preview: item })}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.stateText}>Memuat konser…</Text>
            </View>
          ) : error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Gagal memuat konser"
              message={error}
              actionLabel="Coba Lagi"
              onAction={() => loadEvents()}
            />
          ) : (
            <EmptyState
              icon="search-outline"
              title="Belum ada konser yang cocok"
              message={hasFilter ? 'Coba kata kunci lain atau reset filter untuk melihat semua konser.' : 'Belum ada konser yang dipublikasikan saat ini.'}
              actionLabel={hasFilter ? 'Reset Filter' : undefined}
              onAction={hasFilter ? resetFilters : undefined}
            />
          )
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingHorizontal: SPACING.xl, paddingBottom: 32 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.lg,
  },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandMark: { width: 82, height: 46 },
  brandText: { color: COLORS.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  greeting: { color: COLORS.textSecondary, fontSize: 12, marginTop: 1 },
  avatarBtn: {
    width: 44, height: 44, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  authButtons: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  registerMini: { paddingHorizontal: 10, minHeight: 44, justifyContent: 'center' },
  registerMiniText: { color: COLORS.primary, fontSize: 13, fontWeight: '600' },
  loginBtn: {
    minHeight: 44, paddingHorizontal: 18, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  loginBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  searchWrap: { marginBottom: SPACING.md },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    minHeight: 48, paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: FONTS.sizes.md, paddingVertical: 0 },

  cityList: { gap: SPACING.sm, paddingBottom: SPACING.sm },
  cityChip: {
    minHeight: 40, justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cityChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  cityChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  cityChipTextActive: { color: '#fff' },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: SPACING.md, marginBottom: SPACING.md,
  },
  sectionTitle: { color: COLORS.text, fontSize: FONTS.sizes.lg, fontWeight: '700', letterSpacing: -0.2 },
  countText: { color: COLORS.textMuted, fontSize: 12 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(251,113,133,0.08)',
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.25)',
    borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md,
  },
  errorText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 17 },
  retryBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.sm, backgroundColor: COLORS.surface },
  retryText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },

  stateBox: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: SPACING.xxl },
  stateText: { color: COLORS.textSecondary, fontSize: 12 },
});
