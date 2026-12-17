import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import { useApp } from '../../context/AppContext';
import { validateLogin } from '../../utils/validation';
import { getErrorMessage } from '../../api';

/** S-02 Login — FRD F-AUTH-02. */
export default function LoginScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { login, sessionExpired, clearSessionExpired } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(
    route?.params?.sessionExpired || sessionExpired ? 'Sesi telah berakhir. Silakan masuk kembali.' : null
  );

  useEffect(() => {
    if (sessionExpired) clearSessionExpired();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goAfterAuth = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  };

  const handleLogin = async () => {
    if (loading) return;
    const localErrors = validateLogin({ email, password });
    setErrors(localErrors);
    setGlobalError(null);
    if (Object.keys(localErrors).length) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
      goAfterAuth();
    } catch (err) {
      if (err?.status === 401) {
        setGlobalError('Email atau password salah.');
      } else if (err?.status === 403) {
        setGlobalError(err.message || 'Akun admin hanya dapat menggunakan panel web.');
      } else if (err?.errors) {
        setErrors(err.errors);
        setGlobalError(err.message);
      } else {
        setGlobalError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <TouchableOpacity
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs'))}
            style={styles.backBtn}
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.brandRow}>
            <Image source={require('../../../assets/logo.png')} style={styles.brandMark} resizeMode="contain" />
          </View>

          <Text style={styles.title}>Masuk ke akun</Text>
          <Text style={styles.subtitle}>Lanjutkan pembelian tiket dan kelola tiket digitalmu.</Text>

          {!!globalError && (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
              <Text style={styles.errorBannerText}>{globalError}</Text>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.label}>Email</Text>
            <View style={[styles.inputGroup, errors.email && styles.inputGroupError]}>
              <TextInput
                style={styles.input}
                placeholder="nama@email.com"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: null })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                accessibilityLabel="Email"
              />
            </View>
            {errors.email && <Text style={styles.errText}>{errors.email}</Text>}

            <Text style={styles.label}>Password</Text>
            <View style={[styles.inputGroup, errors.password && styles.inputGroupError]}>
              <TextInput
                style={styles.input}
                placeholder="Masukkan password"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: null })); }}
                secureTextEntry={!showPass}
                autoComplete="password"
                accessibilityLabel="Password"
              />
              <TouchableOpacity
                onPress={() => setShowPass(!showPass)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            {errors.password && <Text style={styles.errText}>{errors.password}</Text>}

            <GradientButton
              title={loading ? 'Memproses...' : 'Masuk'}
              onPress={handleLogin}
              loading={loading}
              style={{ marginTop: SPACING.sm }}
            />

            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => navigation.navigate('Register')}
              activeOpacity={0.85}
            >
              <Text style={styles.registerBtnText}>Buat akun baru</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.demoBtn}
              onPress={() => { setEmail('budi@mail.com'); setPassword('customer123'); setErrors({}); setGlobalError(null); }}
              activeOpacity={0.8}
            >
              <Text style={styles.demoText}>Gunakan akun demo pelanggan</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1, paddingHorizontal: SPACING.xl, paddingBottom: 40 },
  backBtn: {
    width: 44, height: 44, borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 20 },
  brandMark: { width: 104, height: 60 },
  brandText: { color: COLORS.text, fontSize: 14, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: COLORS.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.6 },
  subtitle: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 8, marginBottom: 20 },
  errorBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: 'rgba(251,113,133,0.08)',
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md,
  },
  errorBannerText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  inputGroupError: { borderColor: COLORS.error },
  input: { flex: 1, color: COLORS.text, fontSize: FONTS.sizes.md, paddingVertical: 12 },
  errText: { color: COLORS.error, fontSize: 11, marginTop: -8, marginBottom: SPACING.md, marginLeft: 2 },
  registerBtn: {
    marginTop: SPACING.sm,
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerBtnText: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  demoBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  demoText: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },
});
