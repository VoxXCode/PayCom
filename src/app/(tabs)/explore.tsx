import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Share,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useBuild, getSlotLabel } from '../../context/BuildContext';
import { useAuth } from '../../context/AuthContext';
import { createSavedBuild } from '../../services/buildService';
import PayComLogo from '../../components/PayComLogo';

const PC_HERO_IMAGE = require('../../../assets/images/pc-hero.jpg');

export default function SummaryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();

  const {
    slots,
    filledSlots,
    filledCount,
    totalPrice,
    totalWattage,
    bottleneckText,
    voucherApplied,
    setVoucherApplied,
    language,
    removeSlotItem,
    triggerHaptic,
    formatRupiah,
    formatCompactRupiah,
  } = useBuild();

  const isEn = language === 'en';

  const [activeSegment, setActiveSegment] = useState<'summary' | 'shipping'>('summary');
  const [shippingOption, setShippingOption] = useState<'reguler' | 'express'>('reguler');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'va' | 'transfer'>('qris');
  const [estimatedDelivery, setEstimatedDelivery] = useState<string>('');
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>('');
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (filledCount === 0) {
      setEstimatedDelivery(
        isEn ? 'Waiting for component selection' : 'Menunggu pemilihan komponen'
      );
    } else if (shippingOption === 'express') {
      setEstimatedDelivery(
        isEn
          ? '1 Day (Priority Assembly & Express Test)'
          : '1 Hari (Prioritas Perakitan & Tes Cepat)'
      );
    } else {
      setEstimatedDelivery(
        isEn
          ? '2 - 3 Business Days (Includes 24h Stress Test)'
          : '2 - 3 Hari Kerja (Termasuk 24 Jam Stress Test)'
      );
    }
  }, [shippingOption, filledCount, isEn]);

  const { shippingFee, discount, grandTotal, isCompatible } = useMemo(() => {
    const fee = filledCount > 0 ? (shippingOption === 'express' ? 300000 : 150000) : 0;
    const disc = voucherApplied && filledCount > 0 && totalPrice > 500000 ? 500000 : 0;
    return {
      shippingFee: fee,
      discount: disc,
      grandTotal: Math.max(0, totalPrice + fee - disc),
      isCompatible: filledCount >= 2,
    };
  }, [filledCount, shippingOption, voucherApplied, totalPrice]);

  const handleSelectShipping = useCallback(
    (option: 'reguler' | 'express') => {
      void triggerHaptic('light');
      setShippingOption(option);
      (router as any).setParams({ shipping: option });
    },
    [router, triggerHaptic]
  );

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: isEn
          ? `PayCom Studio PC Build Config:\nTotal: ${formatRupiah(grandTotal)} (${filledCount} Parts, ${totalWattage}W)`
          : `Konfigurasi rakitan PC PayCom Studio:\nTotal: ${formatRupiah(grandTotal)} (${filledCount} Komponen, ${totalWattage}W)`,
      });
    } catch {
      // Abaikan
    }
  }, [filledCount, formatRupiah, grandTotal, isEn, totalWattage]);

  const handleCopyBuildSummary = useCallback(async () => {
    const lines = filledSlots.map(
      (s) =>
        `- ${getSlotLabel(s, language)}: ${s.selectedItem!.name} (${formatRupiah(s.selectedItem!.price)})`
    );
    const text = [
      'PayCom Studio Build Summary',
      ...lines,
      `${isEn ? 'Total Power' : 'Total Daya'}: ${totalWattage}W`,
      `Grand Total: ${formatRupiah(grandTotal)}`,
    ].join('\n');
    await Clipboard.setStringAsync(text);
    await triggerHaptic('success');
    setLinkCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setLinkCopied(false), 2000);
  }, [filledSlots, formatRupiah, grandTotal, isEn, language, totalWattage, triggerHaptic]);

  const handleCheckout = () => {
    if (filledCount === 0) {
      Alert.alert(
        isEn ? 'No Components Selected' : 'Belum Ada Komponen',
        isEn
          ? 'Please select components in the Build PC page before checkout.'
          : 'Silakan pilih komponen terlebih dahulu di halaman Rakit PC sebelum checkout.',
        [
          { text: isEn ? 'Pick Components' : 'Pilih Komponen', onPress: () => router.push('/(tabs)') },
          { text: isEn ? 'Cancel' : 'Batal', style: 'cancel' },
        ]
      );
      return;
    }
    setIsCheckoutModalOpen(true);
  };

  const handleConfirmCheckout = () => {
    setIsCheckoutModalOpen(false);
    void triggerHaptic('success');
    router.push('/invoice');
  };

  const handleDraft = () => {
    if (filledCount === 0) {
      Alert.alert(
        isEn ? 'Empty Build' : 'Rakitan Kosong',
        isEn ? 'Select components first to save a draft.' : 'Pilih komponen terlebih dahulu untuk menyimpan draft.'
      );
      return;
    }
    setDraftName(isEn ? `PC Build (${filledCount} Parts)` : `Rakitan PC (${filledCount} Komponen)`);
    setIsDraftModalOpen(true);
  };

  const handleConfirmSaveDraft = async () => {
    if (!user?.id) {
      Alert.alert(
        isEn ? 'Not Signed In' : 'Belum Masuk',
        isEn
          ? 'Please sign in to your PayCom account to save drafts to the cloud.'
          : 'Silakan masuk ke akun PayCom untuk menyimpan draft ke cloud.'
      );
      return;
    }

    const cleanName = draftName.trim();
    if (!cleanName) {
      Alert.alert(
        isEn ? 'Empty Name' : 'Nama Kosong',
        isEn ? 'Please enter a build draft name first.' : 'Masukkan nama draft rakitan terlebih dahulu.'
      );
      return;
    }

    setIsSavingDraft(true);
    try {
      await createSavedBuild({
        user_id: user.id,
        build_name: cleanName,
        total_price: totalPrice,
        total_wattage: totalWattage,
        filled_count: filledCount,
        slots_json: slots,
      });
      setIsDraftModalOpen(false);
      Alert.alert(
        isEn ? 'Draft Saved to Cloud' : 'Draft Tersimpan di Cloud',
        isEn
          ? `"${cleanName}" has been saved to your Supabase account.`
          : `"${cleanName}" berhasil disimpan ke database Supabase milik akunmu.`,
        [
          {
            text: isEn ? 'View in Settings' : 'Lihat di Profil',
            onPress: () => router.push('/(tabs)/profile'),
          },
          { text: isEn ? 'Close' : 'Tutup', style: 'cancel' },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        isEn ? 'Failed to Save Draft' : 'Gagal Menyimpan Draft',
        err?.message ||
          (isEn ? 'An error occurred while saving to cloud.' : 'Terjadi kesalahan saat menyimpan ke cloud.')
      );
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRemoveVoucher = () => {
    Alert.alert(
      isEn ? 'Remove Voucher' : 'Hapus Voucher',
      isEn
        ? `Remove voucher NEONPC2025 (-${formatRupiah(500000)})?`
        : `Yakin ingin menghapus voucher NEONPC2025 (-${formatRupiah(500000)})?`,
      [
        { text: isEn ? 'Cancel' : 'Batal', style: 'cancel' },
        { text: isEn ? 'Remove' : 'Hapus', style: 'destructive', onPress: () => setVoucherApplied(false) },
      ]
    );
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      {/* Clean Top Header matching PC Mate */}
      <View
        className="w-full bg-white"
        style={{ paddingTop: Math.max(insets.top, 14) }}
      >
        <View className="w-full max-w-[460px] self-center h-14 px-5 flex-row items-center justify-between">
          <PayComLogo variant="orange" size="md" />

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={handleShare}
              accessibilityLabel="Bagikan Ringkasan"
              className="w-11 h-11 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] items-center justify-center"
            >
              <MaterialIcons name="share" size={19} color="#1A1A1A" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                void triggerHaptic('light');
                setIsBookmarked(!isBookmarked);
              }}
              accessibilityLabel="Simpan Favorit"
              className="w-11 h-11 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] items-center justify-center"
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={19}
                color={isBookmarked ? '#FE6900' : '#1A1A1A'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-white"
        contentContainerStyle={{
          paddingTop: 6,
          paddingBottom: 116 + Math.max(insets.bottom, 14),
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[460px] self-center">
          {/* Segmented Pill Control (matching "Popular Choice | Suggested" in Screenshot 3 middle) */}
          <View className="flex-row items-center bg-[#F2F2F2] p-1 rounded-2xl mb-4">
            <TouchableOpacity
              onPress={() => setActiveSegment('summary')}
              activeOpacity={0.85}
              className="flex-1 h-11 rounded-xl items-center justify-center"
              style={{
                backgroundColor: activeSegment === 'summary' ? '#1A1A1A' : 'transparent',
              }}
            >
              <Text
                className="text-[13px] font-semibold"
                style={{ color: activeSegment === 'summary' ? '#FFFFFF' : '#6A6A6A' }}
              >
                {isEn ? 'Build Summary' : 'Ringkasan Rakitan'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveSegment('shipping')}
              activeOpacity={0.85}
              className="flex-1 h-11 rounded-xl items-center justify-center"
              style={{
                backgroundColor: activeSegment === 'shipping' ? '#1A1A1A' : 'transparent',
              }}
            >
              <Text
                className="text-[13px] font-semibold"
                style={{ color: activeSegment === 'shipping' ? '#FFFFFF' : '#6A6A6A' }}
              >
                {isEn ? 'Pricing & Shipping' : 'Rincian & Kirim'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Hero Studio PC Preview Card */}
          <View className="w-full h-[156px] rounded-[20px] bg-[#F2F2F2] overflow-hidden items-center justify-center mb-5">
            <Image
              source={PC_HERO_IMAGE}
              className="w-full h-full"
              style={{ resizeMode: 'cover' }}
            />
          </View>

          {/* 4 Iconic Summary Metric Rows (Exact Screenshot 2 Bottom-Left) */}
          <View className="gap-2.5 mb-5">
            <View className="min-h-[54px] rounded-2xl bg-[#F2F2F2] px-3.5 py-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-9 h-9 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="payments" size={19} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Total Price' : 'Total Harga'}
                </Text>
              </View>
              <Text className="text-[15px] font-bold text-[#1A1A1A]">
                {formatRupiah(grandTotal > 0 ? grandTotal : totalPrice)}
              </Text>
            </View>

            <View className="min-h-[54px] rounded-2xl bg-[#F2F2F2] px-3.5 py-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-9 h-9 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="check-circle-outline" size={19} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Part Compatibility' : 'Kompatibilitas Part'}
                </Text>
              </View>
              <Text
                className="text-[14px] font-semibold"
                style={{ color: isCompatible ? '#22C55E' : '#6A6A6A' }}
              >
                {isCompatible ? (isEn ? 'Compatible' : 'Kompatibel') : bottleneckText}
              </Text>
            </View>

            <View className="min-h-[54px] rounded-2xl bg-[#F2F2F2] px-3.5 py-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-9 h-9 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="bolt" size={19} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Estimated Power' : 'Estimasi Daya'}
                </Text>
              </View>
              <Text className="text-[15px] font-bold text-[#1A1A1A]">{totalWattage}W</Text>
            </View>

            <TouchableOpacity
              onPress={handleCopyBuildSummary}
              activeOpacity={0.78}
              className="min-h-[54px] rounded-2xl bg-[#F2F2F2] px-3.5 py-2.5 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <View className="w-9 h-9 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons
                    name={linkCopied ? 'check' : 'link'}
                    size={19}
                    color={linkCopied ? '#22C55E' : '#1A1A1A'}
                  />
                </View>
                <Text
                  className="text-[13px] font-medium flex-1"
                  style={{ color: linkCopied ? '#22C55E' : '#1A1A1A' }}
                  numberOfLines={1}
                >
                  {linkCopied
                    ? isEn
                      ? 'Build summary copied!'
                      : 'Ringkasan build berhasil disalin!'
                    : 'paycom.studio/builds/aktif'}
                </Text>
              </View>
              <MaterialIcons name="content-copy" size={16} color="#6A6A6A" />
            </TouchableOpacity>
          </View>

          {activeSegment === 'summary' ? (
            <>
              {/* Listed Key PC Parts (Exact Screenshot 3 Middle) */}
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-[18px] font-semibold text-[#1A1A1A]">
                  {isEn ? (
                    <>
                      PC <Text className="text-[#FE6900]">Components</Text>
                    </>
                  ) : (
                    <>
                      Daftar <Text className="text-[#FE6900]">Komponen PC</Text>
                    </>
                  )}
                </Text>
                <TouchableOpacity onPress={() => router.push('/(tabs)')}>
                  <Text className="text-[13px] font-semibold text-[#FE6900]">
                    {isEn ? 'Edit Parts' : 'Ubah Part'}
                  </Text>
                </TouchableOpacity>
              </View>

              {filledCount === 0 ? (
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)')}
                  activeOpacity={0.8}
                  className="p-6 rounded-[20px] bg-[#F5F5F5] items-center justify-center gap-2 mb-5"
                >
                  <View className="w-12 h-12 rounded-2xl bg-white items-center justify-center">
                    <MaterialIcons name="add" size={24} color="#FE6900" />
                  </View>
                  <Text className="text-[15px] font-semibold text-[#1A1A1A]">
                    {isEn ? 'No Components Selected' : 'Belum Ada Komponen Dipilih'}
                  </Text>
                  <Text className="text-[12px] text-[#6A6A6A] text-center">
                    {isEn
                      ? 'Tap to return to Build PC and start choosing parts.'
                      : 'Ketuk untuk kembali ke Rakit PC dan mulai memilih komponen.'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View className="gap-2.5 mb-4">
                  {filledSlots.map((slot) => {
                    const item = slot.selectedItem!;
                    return (
                      <View
                        key={slot.id}
                        className="rounded-[16px] bg-white border border-[#ECECEC] px-2.5 py-2 flex-row items-center justify-between gap-2.5"
                      >
                        <View className="w-11 h-11 rounded-xl bg-[#F5F5F5] overflow-hidden p-1 shrink-0">
                          <Image
                            source={{ uri: item.image }}
                            className="w-full h-full rounded-lg"
                            style={{ resizeMode: 'cover' }}
                          />
                        </View>
                        <View className="flex-1">
                          <Text
                            className="text-[14px] font-medium text-[#1A1A1A]"
                            numberOfLines={1}
                          >
                            {item.name}
                          </Text>
                          <View className="flex-row items-center gap-1.5 mt-0.5">
                            <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                              {formatRupiah(item.price)}
                            </Text>
                            <MaterialIcons name="bolt" size={13} color="#FE6900" />
                            <Text className="text-[11px] text-[#6A6A6A]">{item.wattage}W</Text>
                          </View>
                        </View>

                        <View className="flex-row items-center bg-[#F2F2F2] rounded-xl h-11 px-0.5">
                          <TouchableOpacity
                            onPress={() => router.push('/(tabs)')}
                            accessibilityLabel={`Ganti ${slot.name}`}
                            className="w-10 h-11 items-center justify-center"
                          >
                            <MaterialIcons name="refresh" size={18} color="#1A1A1A" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => removeSlotItem(slot.id)}
                            accessibilityLabel={`Hapus ${slot.name}`}
                            className="w-10 h-11 items-center justify-center"
                          >
                            <MaterialIcons name="close" size={18} color="#1A1A1A" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}

                  {/* Bottom Total Parts Bar (matching Screenshot 3 middle) */}
                  <View className="flex-row items-center justify-between pt-2">
                    <Text className="text-[14px] font-medium text-[#1A1A1A]">
                      {isEn ? `Total Parts: ${filledCount}` : `Total Komponen: ${filledCount}`}
                    </Text>
                    <View className="px-4 py-2 rounded-xl bg-[#F2F2F2]">
                      <Text className="text-[15px] font-bold text-[#1A1A1A]">
                        {formatRupiah(totalPrice)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </>
          ) : (
            /* Pricing & Shipping Breakdown Tab */
            <View className="rounded-[20px] bg-[#F5F5F5] p-4 mb-5 gap-3">
              <View className="flex-row items-center justify-between pb-2.5 border-b border-[#E5E5E5]">
                <Text className="text-[15px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Payment Breakdown' : 'Rincian Pembayaran'}
                </Text>
                <View className="px-2.5 py-1 rounded-full bg-white">
                  <Text className="text-[10px] font-semibold text-[#FE6900]">
                    {isEn ? 'Official USD' : 'IDR Resmi'}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#6A6A6A]">
                  {isEn ? `Subtotal (${filledCount} Parts)` : `Subtotal (${filledCount} Komponen)`}
                </Text>
                <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                  {formatRupiah(totalPrice)}
                </Text>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#6A6A6A]">
                  {isEn ? 'Assembly & Cable Mgmt' : 'Perakitan & Cable Mgmt'}
                </Text>
                <Text className="text-[13px] font-semibold text-[#22C55E]">
                  {isEn ? 'Free' : 'Gratis'}
                </Text>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#6A6A6A]">
                  {isEn ? 'Shipping & Insurance' : 'Ongkir & Asuransi'}
                </Text>
                <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                  {formatRupiah(shippingFee)}
                </Text>
              </View>

              {voucherApplied && filledCount > 0 && totalPrice > 500000 ? (
                <View className="flex-row items-center justify-between p-3 rounded-xl bg-[#FFF3EB]">
                  <View className="flex-row items-center gap-1.5">
                    <MaterialIcons name="confirmation-number" size={16} color="#FE6900" />
                    <Text className="text-[12px] text-[#FE6900] font-bold">NEONPC2025</Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-[12px] text-[#FE6900] font-bold">
                      -{formatRupiah(500000)}
                    </Text>
                    <TouchableOpacity onPress={handleRemoveVoucher} className="p-1">
                      <MaterialIcons name="close" size={16} color="#6A6A6A" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                !voucherApplied && (
                  <TouchableOpacity
                    onPress={() => setVoucherApplied(true)}
                    className="p-3 rounded-xl bg-white flex-row items-center justify-between"
                  >
                    <Text className="text-[12px] font-medium text-[#1A1A1A]">
                      {isEn
                        ? `Apply Voucher NEONPC2025 (-${formatCompactRupiah(500000)})`
                        : `Pasang Voucher NEONPC2025 (-${formatCompactRupiah(500000)})`}
                    </Text>
                    <Text className="text-[12px] font-semibold text-[#FE6900]">
                      {isEn ? 'Apply' : 'Pakai'}
                    </Text>
                  </TouchableOpacity>
                )
              )}

              <View className="pt-2 border-t border-[#E5E5E5] gap-2">
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Shipping Options' : 'Opsi Pengiriman'}
                </Text>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => handleSelectShipping('reguler')}
                    className="flex-1 p-3 rounded-xl border"
                    style={{
                      backgroundColor: shippingOption === 'reguler' ? '#1A1A1A' : '#FFFFFF',
                      borderColor: shippingOption === 'reguler' ? '#1A1A1A' : '#E5E5E5',
                    }}
                  >
                    <Text
                      className="text-[12px] font-semibold"
                      style={{ color: shippingOption === 'reguler' ? '#FFFFFF' : '#1A1A1A' }}
                    >
                      {isEn ? 'Regular' : 'Reguler'} (+{formatCompactRupiah(150000)})
                    </Text>
                    <Text
                      className="text-[10px] mt-0.5"
                      style={{ color: shippingOption === 'reguler' ? '#CCCCCC' : '#6A6A6A' }}
                    >
                      {isEn ? 'Wooden crate + Insurance' : 'Packing kayu + Asuransi'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleSelectShipping('express')}
                    className="flex-1 p-3 rounded-xl border"
                    style={{
                      backgroundColor: shippingOption === 'express' ? '#1A1A1A' : '#FFFFFF',
                      borderColor: shippingOption === 'express' ? '#1A1A1A' : '#E5E5E5',
                    }}
                  >
                    <Text
                      className="text-[12px] font-semibold"
                      style={{ color: shippingOption === 'express' ? '#FFFFFF' : '#1A1A1A' }}
                    >
                      Express (+{formatCompactRupiah(300000)})
                    </Text>
                    <Text
                      className="text-[10px] mt-0.5"
                      style={{ color: shippingOption === 'express' ? '#CCCCCC' : '#6A6A6A' }}
                    >
                      {isEn ? '1-day priority build' : 'Prioritas rakit 1 hari'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text className="text-[11px] text-[#6A6A6A] mt-1">
                  {isEn ? 'Est. arrival:' : 'Estimasi tiba:'}{' '}
                  <Text className="font-semibold text-[#1A1A1A]">{estimatedDelivery}</Text>
                </Text>
              </View>

              <View className="flex-row items-center justify-between pt-3 border-t border-[#E5E5E5]">
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">Grand Total</Text>
                <Text className="text-[19px] font-bold text-[#FE6900]">
                  {formatRupiah(grandTotal)}
                </Text>
              </View>
            </View>
          )}

          {/* Primary Action Buttons: Save Cloud + Checkout */}
          <View className="flex-row gap-2.5 mt-2">
            <TouchableOpacity
              onPress={handleDraft}
              activeOpacity={0.8}
              className="flex-1 h-[52px] rounded-full bg-[#F2F2F2] flex-row items-center justify-center gap-2"
            >
              <MaterialIcons name="cloud-upload" size={18} color="#1A1A1A" />
              <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Save Cloud' : 'Simpan Cloud'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCheckout}
              activeOpacity={0.85}
              className="flex-[1.3] h-[52px] rounded-full bg-[#1A1A1A] flex-row items-center justify-center gap-2"
            >
              <Text className="text-[14px] font-semibold text-white">
                {isEn ? 'Place Order' : 'Kirim Pesanan'}
              </Text>
              <MaterialIcons name="arrow-forward" size={17} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Checkout Modal (Light Mode) */}
      <Modal
        visible={isCheckoutModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsCheckoutModalOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          onPress={() => setIsCheckoutModalOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] border-t border-x border-[#EAEAEA] p-5 gap-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 24),
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-[#EFEFEF]">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="local-shipping" size={20} color="#FE6900" />
                <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Shipping & Payment' : 'Pengiriman & Pembayaran'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsCheckoutModalOpen(false)}
                className="w-11 h-11 items-center justify-center rounded-full bg-[#F2F2F2]"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View className="gap-2">
              <Text className="text-[12px] font-semibold text-[#6A6A6A]">
                {isEn ? 'Select Courier' : 'Pilih Ekspedisi'}
              </Text>
              <View className="flex-row gap-2.5">
                <TouchableOpacity
                  onPress={() => handleSelectShipping('reguler')}
                  className="flex-1 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: shippingOption === 'reguler' ? '#FFF3EB' : '#F7F7F7',
                    borderColor: shippingOption === 'reguler' ? '#FE6900' : '#EBEBEB',
                  }}
                >
                  <Text
                    className="text-[13px] font-semibold"
                    style={{ color: shippingOption === 'reguler' ? '#FE6900' : '#1A1A1A' }}
                  >
                    {isEn ? 'Regular' : 'Reguler'} (+{formatCompactRupiah(150000)})
                  </Text>
                  <Text className="text-[11px] text-[#6A6A6A] mt-0.5">
                    {isEn ? 'Wooden crate + Insurance' : 'Packing kayu + Asuransi'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSelectShipping('express')}
                  className="flex-1 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: shippingOption === 'express' ? '#FFF3EB' : '#F7F7F7',
                    borderColor: shippingOption === 'express' ? '#FE6900' : '#EBEBEB',
                  }}
                >
                  <Text
                    className="text-[13px] font-semibold"
                    style={{ color: shippingOption === 'express' ? '#FE6900' : '#1A1A1A' }}
                  >
                    Express (+{formatCompactRupiah(300000)})
                  </Text>
                  <Text className="text-[11px] text-[#6A6A6A] mt-0.5">
                    {isEn ? 'Build & ship today' : 'Rakit & kirim hari ini'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-[12px] font-semibold text-[#6A6A6A]">
                {isEn ? 'Payment Method' : 'Metode Bayar'}
              </Text>
              <View className="flex-row gap-2">
                {[
                  { id: 'qris', name: 'QRIS' },
                  { id: 'va', name: 'Virtual Account' },
                  { id: 'transfer', name: 'Transfer' },
                ].map((item) => {
                  const active = paymentMethod === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => setPaymentMethod(item.id as any)}
                      className="flex-1 h-11 rounded-xl items-center justify-center border"
                      style={{
                        backgroundColor: active ? '#1A1A1A' : '#F7F7F7',
                        borderColor: active ? '#1A1A1A' : '#EBEBEB',
                      }}
                    >
                      <Text
                        className="text-[12px] font-semibold"
                        style={{ color: active ? '#FFFFFF' : '#1A1A1A' }}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center gap-3">
              <MaterialIcons name="schedule" size={18} color="#FE6900" />
              <View className="flex-1">
                <Text className="text-[11px] text-[#6A6A6A]">
                  {isEn ? 'Est. Arrival' : 'Estimasi Tiba'}
                </Text>
                <Text className="text-[12px] text-[#1A1A1A] font-semibold">{estimatedDelivery}</Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between pt-3 border-t border-[#EFEFEF]">
              <View>
                <Text className="text-[11px] text-[#6A6A6A]">
                  {isEn ? 'Total Payment' : 'Total Pembayaran'}
                </Text>
                <Text className="text-[18px] font-bold text-[#FE6900]">
                  {formatRupiah(grandTotal)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleConfirmCheckout}
                activeOpacity={0.85}
                className="h-12 px-6 rounded-full bg-[#FE6900] flex-row items-center gap-1.5"
              >
                <MaterialIcons name="check" size={18} color="#FFFFFF" />
                <Text className="text-[14px] font-bold text-white">
                  {isEn ? 'Pay Now' : 'Bayar Sekarang'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Draft Save Modal (Light Mode) */}
      <Modal
        visible={isDraftModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDraftModalOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          onPress={() => !isSavingDraft && setIsDraftModalOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] border-t border-x border-[#EAEAEA] p-5 gap-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 24),
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Save Draft to Cloud' : 'Simpan Draft ke Cloud'}
              </Text>
              <TouchableOpacity
                onPress={() => setIsDraftModalOpen(false)}
                disabled={isSavingDraft}
                className="w-11 h-11 items-center justify-center rounded-full bg-[#F2F2F2]"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View className="gap-2">
              <Text className="text-[13px] text-[#1A1A1A] font-medium">
                {isEn ? 'Build Name' : 'Nama Rakitan'}
              </Text>
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                editable={!isSavingDraft}
                placeholder={isEn ? 'Example: 4K RTX Gaming PC' : 'Contoh: PC Gaming 4K RTX'}
                placeholderTextColor="#6A6A6A"
                className="h-12 px-4 rounded-2xl bg-[#F5F5F5] border border-[#E5E5E5] text-[#1A1A1A] text-[14px]"
              />
              <Text className="text-[12px] text-[#6A6A6A]">
                {filledCount} {isEn ? 'parts' : 'komponen'} • {totalWattage}W • {formatRupiah(totalPrice)}
              </Text>
            </View>

            <View className="flex-row gap-2.5 pt-1">
              <TouchableOpacity
                onPress={() => setIsDraftModalOpen(false)}
                disabled={isSavingDraft}
                className="flex-1 h-12 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Cancel' : 'Batal'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmSaveDraft}
                disabled={isSavingDraft}
                className="flex-1 h-12 rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
              >
                {isSavingDraft && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text className="text-[14px] font-bold text-white">
                  {isSavingDraft
                    ? isEn
                      ? 'Saving...'
                      : 'Menyimpan...'
                    : isEn
                      ? 'Save Cloud'
                      : 'Simpan Cloud'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
