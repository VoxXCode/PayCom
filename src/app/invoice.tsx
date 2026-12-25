import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as Clipboard from 'expo-clipboard';
import { useBuild, getSlotLabel } from '../context/BuildContext';
import PayComLogo from '../components/PayComLogo';
import {
  ensureLocalNotificationPermission,
  triggerInstantNotification,
} from '../services/notificationService';

export default function InvoiceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    filledSlots,
    filledCount,
    totalPrice,
    totalWattage,
    voucherApplied,
    language,
    paymentProofPhoto,
    setPaymentProofPhoto,
    triggerHaptic,
    formatRupiah,
  } = useBuild();

  const isEn = language === 'en';

  const [document, setDocument] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [invoiceCopied, setInvoiceCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const { shippingFee, discount, grandTotal } = useMemo(() => {
    const fee = filledCount > 0 ? 150000 : 0;
    const disc = voucherApplied && filledCount > 0 && totalPrice > 500000 ? 500000 : 0;
    return {
      shippingFee: fee,
      discount: disc,
      grandTotal: Math.max(0, totalPrice + fee - disc),
    };
  }, [filledCount, totalPrice, voucherApplied]);

  const pickDocument = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        setDocument(result.assets[0]);
        await triggerHaptic('success');
      }
    } catch (error: any) {
      Alert.alert(
        isEn ? 'Failed to Pick Document' : 'Gagal Memilih Dokumen',
        error?.message ||
          (isEn ? 'Unable to open document picker.' : 'Tidak dapat membuka pemilih dokumen.')
      );
    }
  }, [isEn, triggerHaptic]);

  const handleCopyInvoice = useCallback(async () => {
    const itemsText = filledSlots
      .map(
        (s) =>
          `- ${getSlotLabel(s, language)}: ${s.selectedItem!.name} (${formatRupiah(s.selectedItem!.price)})`
      )
      .join('\n');

    const summary = [
      'INVOICE PAYCOM STUDIO #PC-8891',
      `${isEn ? 'Components' : 'Komponen'} (${filledCount} ${isEn ? 'Items' : 'Item'}):`,
      itemsText || (isEn ? '- No components selected' : '- Belum ada komponen'),
      `${isEn ? 'Estimated Power' : 'Estimasi Daya'}: ${totalWattage}W`,
      `${isEn ? 'Total Payment' : 'Total Pembayaran'}: ${formatRupiah(grandTotal)}`,
    ].join('\n');

    await Clipboard.setStringAsync(summary);
    await triggerHaptic('success');
    setInvoiceCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setInvoiceCopied(false), 2000);
  }, [filledCount, filledSlots, formatRupiah, grandTotal, isEn, language, totalWattage, triggerHaptic]);

  const formatFileSize = (bytes?: number) => {
    if (bytes === undefined || bytes === null) return isEn ? 'Unknown' : 'Tidak diketahui';
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore');
    }
  };

  const handleConfirmPayment = useCallback(async () => {
    void triggerHaptic('success');

    if (Platform.OS !== 'web') {
      try {
        const granted = await ensureLocalNotificationPermission();
        if (granted) {
          await triggerInstantNotification(
            isEn ? 'Payment Confirmed' : 'Konfirmasi Pembayaran',
            isEn ? 'Order is being processed' : 'Pesanan sedang diproses',
            { screen: '/invoice', orderId: 'PC-8891' }
          );
          return;
        }
      } catch {
        // Fallback ke Alert jika izin/notifikasi gagal
      }
    }

    Alert.alert(
      isEn ? 'Payment Confirmed' : 'Konfirmasi Pembayaran',
      isEn ? 'Order is being processed' : 'Pesanan sedang diproses'
    );
  }, [isEn, triggerHaptic]);

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: Math.max(insets.top, 14) }}>
      <StatusBar style="dark" />

      {/* Clean Light Header */}
      <View className="w-full max-w-[460px] self-center h-14 px-5 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={handleClose}
          accessibilityLabel="Kembali"
          className="w-11 h-11 rounded-full bg-[#F5F5F5] items-center justify-center"
        >
          <MaterialIcons name="chevron-left" size={26} color="#1A1A1A" />
        </TouchableOpacity>

        <Text className="text-[17px] font-semibold text-[#1A1A1A]">Invoice #PC-8891</Text>

        <View className="px-3 py-1 rounded-full bg-[#FFF3EB]">
          <Text className="text-[11px] font-semibold text-[#FE6900]">
            {isEn ? 'Official' : 'Resmi'}
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[460px] self-center gap-4">
          {/* Receipt Header Card */}
          <View className="p-4 rounded-[20px] bg-[#F5F5F5] gap-3">
            <View className="flex-row items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <View>
                <PayComLogo variant="orange" size="sm" />
                <Text className="text-[11px] text-[#6A6A6A] mt-1">
                  {isEn ? 'Official PC Assembly Lab' : 'Laboratorium Perakitan PC Resmi'}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-[10px] text-[#6A6A6A]">{isEn ? 'Date' : 'Tanggal'}</Text>
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'October 20, 2026' : '20 Oktober 2026'}
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between">
              <View>
                <Text className="text-[10px] text-[#6A6A6A]">
                  {isEn ? 'Recipient' : 'Penerima'}
                </Text>
                <Text className="text-[13px] font-semibold text-[#1A1A1A]">Builder PayCom</Text>
                <Text className="text-[11px] text-[#6A6A6A]">Malang, Jawa Timur</Text>
              </View>
              <View className="items-end">
                <Text className="text-[10px] text-[#6A6A6A]">
                  {isEn ? 'Estimated Power' : 'Estimasi Daya'}
                </Text>
                <Text className="text-[13px] font-bold text-[#FE6900]">{totalWattage} Watt</Text>
                <Text className="text-[11px] text-[#6A6A6A]">
                  {filledCount} {isEn ? 'Parts' : 'Komponen'}
                </Text>
              </View>
            </View>
          </View>

          {/* Components Breakdown */}
          <View className="rounded-[20px] bg-white border border-[#ECECEC] p-4 gap-3">
            <Text className="text-[15px] font-semibold text-[#1A1A1A] pb-2 border-b border-[#F0F0F0]">
              {isEn ? `Components List (${filledCount} Items)` : `Daftar Komponen (${filledCount} Item)`}
            </Text>

            {filledCount === 0 ? (
              <Text className="text-[12px] text-[#6A6A6A] py-2">
                {isEn ? 'No components selected yet.' : 'Belum ada komponen yang dipilih.'}
              </Text>
            ) : (
              filledSlots.map((slot) => {
                const item = slot.selectedItem!;
                return (
                  <View
                    key={slot.id}
                    className="flex-row items-center gap-3 py-2 border-b border-[#F5F5F5]"
                  >
                    <Image
                      source={{ uri: item.image }}
                      className="w-11 h-11 rounded-xl bg-[#F5F5F5] shrink-0"
                      style={{ resizeMode: 'cover' }}
                    />
                    <View className="flex-1">
                      <Text className="text-[10px] text-[#FE6900] font-semibold uppercase">
                        {getSlotLabel(slot, language)} ({slot.category})
                      </Text>
                      <Text className="text-[13px] text-[#1A1A1A] font-medium" numberOfLines={1}>
                        {item.name}
                      </Text>
                    </View>
                    <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                      {formatRupiah(item.price)}
                    </Text>
                  </View>
                );
              })
            )}

            <View className="gap-2 pt-1">
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-[#6A6A6A]">
                  {isEn ? 'Components Subtotal' : 'Subtotal Komponen'}
                </Text>
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                  {formatRupiah(totalPrice)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-[#6A6A6A]">
                  {isEn ? 'Assembly & Cable Mgmt' : 'Jasa Perakitan & Cable Mgmt'}
                </Text>
                <Text className="text-[12px] font-semibold text-[#22C55E]">
                  {isEn ? 'Free' : 'Gratis'}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-[#6A6A6A]">
                  {isEn ? '24h Non-Stop Stress Test' : 'Stress Test 24 Jam Non-Stop'}
                </Text>
                <Text className="text-[12px] font-semibold text-[#22C55E]">
                  {isEn ? 'Included' : 'Termasuk'}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-[#6A6A6A]">
                  {isEn ? 'Insurance & Wooden Crate' : 'Asuransi & Packing Kayu'}
                </Text>
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                  {formatRupiah(shippingFee)}
                </Text>
              </View>
              {discount > 0 && (
                <View className="flex-row justify-between">
                  <Text className="text-[12px] text-[#FE6900]">Voucher (NEONPC2025)</Text>
                  <Text className="text-[12px] font-semibold text-[#FE6900]">
                    -{formatRupiah(discount)}
                  </Text>
                </View>
              )}

              <View className="flex-row justify-between pt-3 border-t border-[#F0F0F0] items-center">
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Total Payment' : 'Total Pembayaran'}
                </Text>
                <Text className="text-[19px] font-bold text-[#FE6900]">
                  {formatRupiah(grandTotal)}
                </Text>
              </View>
            </View>
          </View>

          {/* Bukti Pembayaran / Dokumen (expo-document-picker & expo-camera) */}
          <View className="rounded-[20px] bg-[#F5F5F5] p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="attach-file" size={18} color="#FE6900" />
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Payment Proof / Document' : 'Bukti Pembayaran / Dokumen'}
                </Text>
              </View>
              {document && (
                <TouchableOpacity
                  onPress={() => setDocument(null)}
                  className="px-2.5 py-1 rounded-full bg-[#FEF2F2]"
                >
                  <Text className="text-[10px] font-semibold text-[#DC2626]">
                    {isEn ? 'Remove File' : 'Hapus File'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={pickDocument}
                activeOpacity={0.85}
                className="flex-1 h-12 rounded-2xl bg-[#1A1A1A] flex-row items-center justify-center gap-1.5"
              >
                <MaterialIcons name="upload-file" size={17} color="#FFFFFF" />
                <Text className="text-[13px] font-semibold text-white">
                  {isEn ? 'Pick Document' : 'Pilih Dokumen'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  router.push({ pathname: '/camera', params: { target: 'invoice' } })
                }
                activeOpacity={0.85}
                className="flex-1 h-12 rounded-2xl bg-white border border-[#E5E5E5] flex-row items-center justify-center gap-1.5"
              >
                <MaterialIcons name="photo-camera" size={17} color="#1A1A1A" />
                <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Take Photo' : 'Ambil Foto'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Captured Camera Photo Preview */}
            {paymentProofPhoto && (
              <View className="p-3 rounded-2xl bg-white gap-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[11px] font-semibold text-[#22C55E] uppercase">
                    {isEn ? 'Proof Photo Attached (Camera)' : 'Foto Bukti Terlampir (Kamera)'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPaymentProofPhoto(null)}
                    className="px-2.5 py-1 rounded-full bg-[#FEF2F2]"
                  >
                    <Text className="text-[10px] font-semibold text-[#DC2626]">
                      {isEn ? 'Remove Photo' : 'Hapus Foto'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View className="w-full h-44 rounded-xl overflow-hidden bg-[#F2F2F2]">
                  <Image
                    source={{ uri: paymentProofPhoto }}
                    className="w-full h-full"
                    style={{ resizeMode: 'cover' }}
                  />
                </View>
              </View>
            )}

            {/* Selected Document Metadata */}
            {document ? (
              <View className="p-3.5 rounded-2xl bg-white gap-1.5">
                <View>
                  <Text className="text-[10px] text-[#6A6A6A] uppercase font-semibold">
                    {isEn ? 'File Name' : 'Nama File'}
                  </Text>
                  <Text className="text-[13px] text-[#1A1A1A] font-semibold">{document.name}</Text>
                </View>
                <View className="flex-row gap-4 mt-1">
                  <View className="flex-1">
                    <Text className="text-[10px] text-[#6A6A6A] uppercase font-semibold">
                      {isEn ? 'Size' : 'Ukuran'}
                    </Text>
                    <Text className="text-[12px] text-[#1A1A1A]">{formatFileSize(document.size)}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] text-[#6A6A6A] uppercase font-semibold">
                      MIME Type
                    </Text>
                    <Text className="text-[12px] text-[#1A1A1A]">
                      {document.mimeType ?? (isEn ? 'Unknown' : 'Tidak diketahui')}
                    </Text>
                  </View>
                </View>
                <View className="mt-1">
                  <Text className="text-[10px] text-[#6A6A6A] uppercase font-semibold">URI</Text>
                  <Text className="text-[11px] text-[#6A6A6A]" numberOfLines={2}>
                    {document.uri}
                  </Text>
                </View>
              </View>
            ) : !paymentProofPhoto ? (
              <Text className="text-[12px] text-[#6A6A6A] leading-relaxed">
                {isEn
                  ? 'Select a PDF/image file from your device or take a photo directly to attach payment proof.'
                  : 'Pilih file PDF/gambar dari perangkat atau ambil foto langsung untuk melampirkan bukti transaksi.'}
              </Text>
            ) : null}
          </View>

          {/* Bottom Action Buttons */}
          <View className="gap-2.5 pt-1">
            <TouchableOpacity
              onPress={handleCopyInvoice}
              activeOpacity={0.82}
              className="w-full h-[50px] rounded-full bg-[#F2F2F2] items-center justify-center flex-row gap-2"
            >
              <MaterialIcons
                name={invoiceCopied ? 'check' : 'content-copy'}
                size={18}
                color={invoiceCopied ? '#22C55E' : '#1A1A1A'}
              />
              <Text
                className="text-[13px] font-semibold"
                style={{ color: invoiceCopied ? '#22C55E' : '#1A1A1A' }}
              >
                {invoiceCopied
                  ? isEn
                    ? 'Invoice Summary Copied!'
                    : 'Ringkasan Invoice Tersalin!'
                  : isEn
                    ? 'Copy Invoice Summary'
                    : 'Salin Ringkasan Invoice'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirmPayment}
              activeOpacity={0.88}
              className="w-full h-[54px] rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
            >
              <MaterialIcons name="check" size={19} color="#FFFFFF" />
              <Text className="text-[14px] font-bold text-white">
                {isEn ? 'Confirm Payment' : 'Konfirmasi Pembayaran'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
