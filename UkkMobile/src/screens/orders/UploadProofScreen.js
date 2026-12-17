import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import GradientButton from '../../components/GradientButton';
import ScreenHeader from '../../components/ScreenHeader';
import { pickImageFromLibrary, pickImageFromCamera } from '../../utils/platformUtils';
import { formatFileSize, formatRupiah } from '../../utils/format';
import { validateProofFile } from '../../utils/validation';
import { uploadPaymentProof, getErrorMessage } from '../../api';
import { track } from '../../utils/analytics';

/** S-09 Upload Bukti Pembayaran — FRD F-ORD-02. */
export default function UploadProofScreen({ route, navigation }) {
  const { order } = route.params;
  const insets = useSafeAreaInsets();
  const [asset, setAsset] = useState(null);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const isReupload = order.status === 'rejected';

  const chooseImage = async (source) => {
    if (uploading) return;
    setError(null);
    const result = source === 'camera' ? await pickImageFromCamera() : await pickImageFromLibrary();
    if (!result || result.canceled || !result.assets?.length) return;
    const picked = result.assets[0];
    const fileError = validateProofFile(picked);
    if (fileError) {
      setError(fileError);
      setAsset(null);
      return;
    }
    setAsset(picked);
  };

  const handleSubmit = async () => {
    if (uploading) return;
    if (!asset) {
      setError('File bukti pembayaran wajib dipilih');
      return;
    }
    const fileError = validateProofFile(asset);
    if (fileError) {
      setError(fileError);
      return;
    }

    setError(null);
    setUploading(true);
    try {
      await uploadPaymentProof(
        order.id,
        { ...asset, fieldName: 'payment_proof' },
        order.payment_method || undefined
      );
      track('upload_proof', { order_id: order.id, order_code: order.order_code });
      navigation.replace('OrderDetail', {
        orderId: order.id,
        notice: 'Bukti pembayaran terkirim. Menunggu verifikasi admin.',
      });
    } catch (err) {
      if (err?.errors?.payment_proof) setError(err.errors.payment_proof);
      else if (err?.errors?.payment_method) setError(err.errors.payment_method);
      else setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isReupload ? 'Upload Ulang Bukti' : 'Upload Bukti Pembayaran'}
        subtitle={order.order_code}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
      >
        <View style={styles.orderCard}>
          <Text style={styles.orderLabel}>Total yang harus dibayar</Text>
          <Text style={styles.orderAmount}>{formatRupiah(order.total_amount)}</Text>
          <Text style={styles.orderMeta}>Kode Pesanan: {order.order_code}</Text>
          {isReupload && (
            <View style={styles.reuploadBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={COLORS.error} />
              <Text style={styles.reuploadText}>Pembayaran sebelumnya ditolak. Unggah bukti pembayaran yang benar.</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pilih Bukti Pembayaran</Text>
          <Text style={styles.cardSub}>
            Format JPG, PNG, atau WEBP. Ukuran maksimal 3 MB.
          </Text>

          <View style={styles.pickRow}>
            <TouchableOpacity
              style={styles.pickBtn}
              onPress={() => chooseImage('library')}
              activeOpacity={0.85}
              disabled={uploading}
            >
              <Ionicons name="images-outline" size={20} color={COLORS.primary} />
              <Text style={styles.pickBtnText}>Dari Galeri</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pickBtn}
              onPress={() => chooseImage('camera')}
              activeOpacity={0.85}
              disabled={uploading}
            >
              <Ionicons name="camera-outline" size={20} color={COLORS.primary} />
              <Text style={styles.pickBtnText}>Ambil Foto</Text>
            </TouchableOpacity>
          </View>

          {asset && (
            <View style={styles.previewWrap}>
              <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="cover" />
              <View style={styles.fileInfo}>
                <Ionicons name="document-attach-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.fileName} numberOfLines={1}>
                  {asset.fileName || 'bukti-pembayaran.jpg'}
                </Text>
                <Text style={styles.fileSize}>{formatFileSize(asset.fileSize || asset.size || 0)}</Text>
              </View>
            </View>
          )}

          {!!error && (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </View>

        <View style={styles.tipBox}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.info} />
          <Text style={styles.tipText}>
            Pastikan nominal, nama penerima, dan tanggal transfer terlihat jelas pada foto bukti.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <GradientButton
          title={uploading ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
          onPress={handleSubmit}
          loading={uploading}
          disabled={!asset}
          icon={<Ionicons name="cloud-upload-outline" size={17} color="#fff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.xl, gap: SPACING.md },

  orderCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
    ...SHADOWS.small,
  },
  orderLabel: { color: COLORS.textSecondary, fontSize: 12 },
  orderAmount: { color: COLORS.primary, fontSize: FONTS.sizes.xxl, fontWeight: '800', marginTop: 4 },
  orderMeta: { color: COLORS.textMuted, fontSize: 11, marginTop: 4 },
  reuploadBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginTop: SPACING.md, padding: SPACING.md,
    backgroundColor: 'rgba(251,113,133,0.08)', borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.25)',
  },
  reuploadText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 17 },

  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg,
  },
  cardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  cardSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },

  pickRow: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md },
  pickBtn: {
    flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardLight,
  },
  pickBtnText: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },

  previewWrap: { marginTop: SPACING.md },
  preview: { width: '100%', height: 200, borderRadius: RADIUS.lg, backgroundColor: COLORS.surfaceLight },
  fileInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  fileName: { flex: 1, color: COLORS.textSecondary, fontSize: 12 },
  fileSize: { color: COLORS.textMuted, fontSize: 11 },

  errorBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginTop: SPACING.md, padding: SPACING.md,
    backgroundColor: 'rgba(251,113,133,0.08)', borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: 'rgba(251,113,133,0.25)',
  },
  errorText: { flex: 1, color: COLORS.error, fontSize: 12, lineHeight: 17, fontWeight: '600' },

  tipBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    padding: SPACING.md, backgroundColor: 'rgba(61,224,255,0.08)',
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(61,224,255,0.2)',
  },
  tipText: { flex: 1, color: COLORS.info, fontSize: 12, lineHeight: 18 },

  footer: {
    paddingHorizontal: SPACING.xl, paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
});
