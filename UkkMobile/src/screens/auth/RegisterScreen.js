import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import { useApp } from '../../context/AppContext';
import { validateRegister } from '../../utils/validation';
import { getErrorMessage } from '../../api';

/** S-03 Register — FRD F-AUTH-01. */
export default function RegisterScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { register } = useApp();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [emailExists, setEmailExists] = useState(false);

  const setField = (key, val) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: null }));
    if (key === 'email') setEmailExists(false);
  };

  const validate = () => {
    const errs = validateRegister(form);
    if (!form.confirm) errs.confirm = 'Konfirmasi password wajib diisi';
    else if (form.password !== form.confirm) errs.confirm = 'Konfirmasi password tidak cocok';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const goAfterAuth = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  };

  const handleRegister = async () => {
    if (loading) return;
    setGlobalError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      goAfterAuth();
    } catch (err) {
      if (err?.status === 409) {
        setErrors((e) => ({ ...e, email: 'Email sudah terdaftar' }));
        setEmailExists(true);
      } else if (err?.errors) {
        setErrors((e) => ({ ...e, ...err.errors }));
        setGlobalError(err.message || null);
      } else {
        // Jaringan gagal: pesan + form tidak hilang (FRD F-AUTH-01).
        setGlobalError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: 'name', label: 'Nama Lengkap', placeholder: 'Nama kamu', type: 'default', autoCapitalize: 'words' },
    { key: 'email', label: 'Email', placeholder: 'nama@email.com', type: 'email-address', autoCapitalize: 'none' },
    { key: 'phone', label: 'Nomor Telepon (opsional)', placeholder: '08xxxxxxxxxx', type: 'phone-pad', autoCapitalize: 'none' },
  ];

  const passwordFields = [
    { key: 'password', label: 'Password', placeholder: 'Minimal 6 karakter', show: showPass, toggle: () => setShowPass(!showPass) },
    { key: 'confirm', label: 'Konfirmasi Password', placeholder: 'Ulangi password', show: showConfirm, toggle: () => setShowConfirm(!showConfirm) },
  ];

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

          <Text style={styles.title}>Buat akun baru</Text>
          <Text style={styles.subtitle}>Daftar sekali untuk memesan tiket dan menyimpan tiket digital.</Text>

          {!!globalError && (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
              <Text style={styles.errorBannerText}>{globalError}</Text>
            </View>
          )}

          <View style={styles.card}>
            {fields.map(({ key, label, placeholder, type, autoCapitalize }) => (
              <View key={key}>
                <Text style={styles.label}>{label}</Text>
                <View style={[styles.inputGroup, errors[key] && styles.inputGroupError]}>
                  <TextInput
                    style={styles.input}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.textMuted}
                    value={form[key]}
                    onChangeText={(t) => setField(key, t)}
                    keyboardType={type}
                    autoCapitalize={autoCapitalize}
                    accessibilityLabel={label}
                  />
                </View>
                {errors[key] && <Text style={styles.errText}>{errors[key]}</Text>}
                {key === 'email' && emailExists && (
                  <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLink}>
                    <Text style={styles.loginLinkText}>Sudah punya akun? Masuk</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {passwordFields.map(({ key, label, placeholder, show, toggle }) => (
              <View key={key}>
                <Text style={styles.label}>{label}</Text>
                <View style={[styles.inputGroup, errors[key] && styles.inputGroupError]}>
                  <TextInput
                    style={styles.input}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.textMuted}
                    value={form[key]}
                    onChangeText={(t) => setField(key, t)}
                    secureTextEntry={!show}
                    autoCapitalize="none"
                    accessibilityLabel={label}
                  />
                  <TouchableOpacity onPress={toggle} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
                  </TouchableOpacity>
                </View>
                {errors[key] && <Text style={styles.errText}>{errors[key]}</Text>}
              </View>
            ))}

            <GradientButton
              title={loading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
              onPress={handleRegister}
              loading={loading}
              style={{ marginTop: SPACING.md }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Sudah punya akun? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Masuk</Text>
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
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  inputGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  inputGroupError: { borderColor: COLORS.error },
  input: { flex: 1, color: COLORS.text, fontSize: FONTS.sizes.md, paddingVertical: 12 },
  errText: { color: COLORS.error, fontSize: 11, marginTop: 4, marginLeft: 2 },
  loginLink: { marginTop: 6 },
  loginLinkText: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  footerText: { color: COLORS.textSecondary, fontSize: 12 },
  footerLink: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
});
