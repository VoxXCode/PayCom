import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useBuild } from '../../context/BuildContext';
import { useAuth } from '../../context/AuthContext';
import { createSavedBuild } from '../../services/buildService';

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
    triggerHaptic,
    resetSlots,
    formatRupiah
  } = useBuild();

  const [shippingOption, setShippingOption] = useState<'reguler' | 'express'>('reguler');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'va' | 'transfer'>('qris');
  const [estimatedDelivery, setEstimatedDelivery] = useState<string>('2 - 3 Hari Kerja');
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>('');
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  useEffect(() => {
    if (filledCount === 0) {
      setEstimatedDelivery('Menunggu pemilihan komponen');
    } else if (shippingOption === 'express') {
      setEstimatedDelivery('1 Hari (Prioritas Perakitan & Tes Cepat)');
    } else {
      setEstimatedDelivery('2 - 3 Hari Kerja (Termasuk 24 Jam Stress Test)');
    }
  }, [shippingOption, filledCount]);

  const shippingFee = filledCount > 0 ? (shippingOption === 'express' ? 300000 : 150000) : 0;
  const discount = (voucherApplied && filledCount > 0 && totalPrice > 500000) ? 500000 : 0;
  const grandTotal = Math.max(0, totalPrice + shippingFee - discount);

  const handleSelectShipping = (option: 'reguler' | 'express') => {
    setShippingOption(option);
    (router as any).setParams({ shipping: option });
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Lihat konfigurasi rakitan PC saya di PayCom Studio!\nTotal: ${formatRupiah(grandTotal)} (${filledCount} Komponen, ${totalWattage}W)`,
      });
    } catch {
      // Ignored
    }
  };

  const handleCheckout = () => {
    if (filledCount === 0) {
      Alert.alert(
        'Belum Ada Komponen',
        'Silakan pilih komponen terlebih dahulu di halaman Komponen sebelum checkout.',
        [
          { text: 'Pilih Komponen', onPress: () => router.push('/(tabs)') },
          { text: 'Batal', style: 'cancel' }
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
      Alert.alert('Rakitan Kosong', 'Pilih komponen terlebih dahulu untuk menyimpan draft.');
      return;
    }
    setDraftName(`Rakitan PC (${filledCount} Komponen)`);
    setIsDraftModalOpen(true);
  };

  const handleConfirmSaveDraft = async () => {
    if (!user?.id) {
      Alert.alert('Belum Masuk', 'Silakan masuk ke akun PayCom untuk menyimpan draft ke cloud.');
      return;
    }

    const cleanName = draftName.trim();
    if (!cleanName) {
      Alert.alert('Nama Kosong', 'Masukkan nama draft rakitan terlebih dahulu.');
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
        'Draft Tersimpan di Cloud',
        `"${cleanName}" berhasil disimpan ke database Supabase milik akunmu.`,
        [
          { text: 'Lihat di Profil', onPress: () => router.push('/(tabs)/profile') },
          { text: 'Tutup', style: 'cancel' },
        ]
      );
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan Draft', err?.message || 'Terjadi kesalahan saat menyimpan ke cloud.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRemoveVoucher = () => {
    Alert.alert(
      'Hapus Voucher',
      'Yakin ingin menghapus voucher NEONPC2025 (-Rp 500.000)?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => setVoucherApplied(false) },
      ],
    );
  };

  return (
    <View className="flex-1 bg-[#0b132b] relative">
      <StatusBar style="light" />

      {/* Top Header */}
      <View
        className="w-full z-40 bg-[#0f172a] border-b border-[#1e293b]"
        style={{ paddingTop: Math.max(insets.top, 14) }}
      >
        <View className="h-14 px-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/(tabs)')}
              className="w-8 h-8 rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 items-center justify-center"
            >
              <MaterialIcons name="arrow-back" size={18} color="#94a3b8" />
            </TouchableOpacity>
            <Text className="text-[17px] font-extrabold text-white">
              Ringkasan Rakitan
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={handleShare}
              className="w-8 h-8 rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 items-center justify-center"
            >
              <MaterialIcons name="share" size={16} color="#94a3b8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsBookmarked(!isBookmarked)}
              className="w-8 h-8 rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 items-center justify-center"
            >
              <Ionicons
                name={isBookmarked ? "bookmark" : "bookmark-outline"}
                size={16}
                color={isBookmarked ? "#60a5fa" : "#94a3b8"}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-[#0b132b]"
        contentContainerStyle={{
          paddingTop: 14,
          paddingBottom: 160 + Math.max(insets.bottom, 16),
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Rig Preview Card */}
        <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 mb-4 shadow-sm relative overflow-hidden">
          <View className="flex-row items-center justify-between mb-2">
            <View className="px-2.5 py-0.5 rounded-full bg-[#2563eb]/20 border border-[#3b82f6]/50">
              <Text className="text-[10px] font-bold text-[#60a5fa] uppercase">
                PayCom Custom Build
              </Text>
            </View>
          </View>

          <Text className="text-[20px] font-extrabold text-white leading-tight">
            Next-Gen Gaming & AI Rig
          </Text>
          <Text className="text-[22px] font-extrabold text-[#60a5fa] mt-1">
            {formatRupiah(totalPrice)}
          </Text>

          <View className="mt-4">
            <Text className="text-[12px] font-bold text-[#94a3b8] mb-2 uppercase tracking-wider">
              Specifications
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <View className="px-3 py-2 rounded-xl bg-[#0b132b] border border-[#1e293b] flex-row items-center gap-1.5">
                <MaterialIcons name="bolt" size={14} color="#60a5fa" />
                <Text className="text-[11px] text-white font-semibold">{totalWattage}W TDP</Text>
              </View>

              <View className="px-3 py-2 rounded-xl bg-[#0b132b] border border-[#1e293b] flex-row items-center gap-1.5">
                <MaterialIcons name="memory" size={14} color="#60a5fa" />
                <Text className="text-[11px] text-white font-semibold">{filledCount}/5 Parts</Text>
              </View>

              <View className="px-3 py-2 rounded-xl bg-[#0b132b] border border-[#1e293b] flex-row items-center gap-1.5">
                <MaterialIcons name="speed" size={14} color="#60a5fa" />
                <Text className="text-[11px] text-white font-semibold">{bottleneckText}</Text>
              </View>

              <View className="px-3 py-2 rounded-xl bg-[#0b132b] border border-[#1e293b] flex-row items-center gap-1.5">
                <MaterialIcons name="verified" size={14} color="#60a5fa" />
                <Text className="text-[11px] text-white font-semibold">Garansi 1 Thn</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Installed Components List */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-[13px] font-bold text-white uppercase tracking-wider">
              Komponen Terpasang ({filledCount})
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)')}>
              <Text className="text-[12px] font-bold text-[#60a5fa]">Ubah Part</Text>
            </TouchableOpacity>
          </View>

          {filledCount === 0 ? (
            <TouchableOpacity
              onPress={() => router.push('/(tabs)')}
              className="p-5 rounded-2xl border border-[#3b82f6]/50 bg-[#131d3b] items-center justify-center gap-2"
            >
              <MaterialIcons name="add-circle-outline" size={28} color="#60a5fa" />
              <Text className="text-[13px] text-white font-bold">Belum Ada Komponen Dipilih</Text>
              <Text className="text-[11px] text-[#cbd5e1] text-center">
                Buka tab Komponen untuk mulai memilih part PC rakitan impianmu.
              </Text>
            </TouchableOpacity>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {filledSlots.map((slot) => {
                const item = slot.selectedItem!;
                return (
                  <View
                    key={slot.id}
                    className="w-56 p-3 rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 flex-row items-center gap-3 shadow-sm"
                  >
                    <Image
                      source={{ uri: item.image }}
                      className="w-12 h-12 rounded-xl bg-[#0b132b] border border-[#1e293b] shrink-0"
                      style={{ resizeMode: 'cover' }}
                    />
                    <View className="flex-1">
                      <Text className="text-[10px] font-bold text-[#60a5fa] uppercase" numberOfLines={1}>
                        {slot.name}
                      </Text>
                      <Text className="text-[12px] text-white font-bold mt-0.5" numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text className="text-[11px] text-[#cbd5e1] font-bold mt-0.5">
                        {formatRupiah(item.price)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Pricing Breakdown Card */}
        <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 mb-4 gap-2.5 shadow-sm">
          <View className="flex-row items-center justify-between pb-2 border-b border-[#1e293b]">
            <Text className="text-[14px] font-bold text-white">Rincian Pembayaran</Text>
            <View className="px-2 py-0.5 rounded-full bg-[#2563eb]/20 border border-[#3b82f6]/40">
              <Text className="text-[10px] font-bold text-[#60a5fa]">IDR / Resmi</Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between py-1">
            <Text className="text-[12px] text-[#cbd5e1]">Subtotal ({filledCount} Komponen)</Text>
            <Text className="text-[13px] font-bold text-white">{formatRupiah(totalPrice)}</Text>
          </View>

          <View className="flex-row items-center justify-between py-1">
            <Text className="text-[12px] text-[#cbd5e1]">Perakitan & Cable Mgmt</Text>
            <Text className="text-[12px] font-bold text-[#60a5fa]">Gratis (Hemat 250rb)</Text>
          </View>

          <View className="flex-row items-center justify-between py-1">
            <Text className="text-[12px] text-[#cbd5e1]">Ongkir & Asuransi</Text>
            <Text className="text-[13px] font-bold text-white">{formatRupiah(shippingFee)}</Text>
          </View>

          {voucherApplied && filledCount > 0 && totalPrice > 500000 && (
            <View className="flex-row items-center justify-between p-2.5 rounded-xl bg-[#0b132b] border border-[#3b82f6]/40 my-1">
              <View className="flex-row items-center gap-1.5">
                <MaterialIcons name="confirmation-number" size={14} color="#60a5fa" />
                <Text className="text-[11px] text-[#60a5fa] font-bold">NEONPC2025</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-[12px] text-[#60a5fa] font-bold">-Rp 500.000</Text>
                <TouchableOpacity onPress={handleRemoveVoucher}>
                  <MaterialIcons name="close" size={14} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View className="flex-row items-center justify-between pt-2 border-t border-[#1e293b]">
            <Text className="text-[14px] font-bold text-white">Grand Total</Text>
            <Text className="text-[18px] font-extrabold text-[#60a5fa]">
              {formatRupiah(grandTotal)}
            </Text>
          </View>
        </View>

        {/* Quick action tools */}
        <View className="mb-6">
          <TouchableOpacity
            onPress={handleDraft}
            className="w-full py-3 rounded-xl bg-[#131d3b] border border-[#3b82f6]/50 flex-row items-center justify-center gap-1.5 shadow-sm"
          >
            <MaterialIcons name="cloud-upload" size={16} color="#60a5fa" />
            <Text className="text-white text-[12px] font-bold">Simpan ke Cloud</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Buy Now Checkout Modal (Pengiriman & Pembayaran) */}
      <Modal
        visible={isCheckoutModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsCheckoutModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/70">
          <View
            className="bg-[#0f172a] rounded-t-3xl p-5 border-t border-[#3b82f6]/50 gap-4"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-[#1e293b]">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="local-shipping" size={20} color="#60a5fa" />
                <Text className="text-[16px] font-bold text-white">Pengiriman & Pembayaran</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsCheckoutModalOpen(false)}
                className="w-8 h-8 items-center justify-center rounded-full bg-[#131d3b]"
              >
                <MaterialIcons name="close" size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View className="gap-2">
              <Text className="text-[11px] font-semibold text-[#cbd5e1]">Pilih Ekspedisi:</Text>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={() => handleSelectShipping('reguler')}
                  className={`flex-1 p-3 rounded-xl border ${
                    shippingOption === 'reguler'
                      ? 'bg-[#2563eb]/20 border-[#3b82f6]'
                      : 'bg-[#131d3b] border-[#1e293b]'
                  }`}
                >
                  <Text className={`text-[12px] font-bold ${
                    shippingOption === 'reguler' ? 'text-[#60a5fa]' : 'text-white'
                  }`}>
                    Reguler (+150rb)
                  </Text>
                  <Text className="text-[10px] text-[#94a3b8] mt-0.5">Packing kayu + Asuransi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSelectShipping('express')}
                  className={`flex-1 p-3 rounded-xl border ${
                    shippingOption === 'express'
                      ? 'bg-[#2563eb]/20 border-[#3b82f6]'
                      : 'bg-[#131d3b] border-[#1e293b]'
                  }`}
                >
                  <Text className={`text-[12px] font-bold ${
                    shippingOption === 'express' ? 'text-[#60a5fa]' : 'text-white'
                  }`}>
                    Express (+300rb)
                  </Text>
                  <Text className="text-[10px] text-[#94a3b8] mt-0.5">Rakit & kirim hari ini</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-[11px] font-semibold text-[#cbd5e1]">Metode Bayar:</Text>
              <View className="flex-row gap-2">
                {[
                  { id: 'qris', name: 'QRIS' },
                  { id: 'va', name: 'Virtual Account' },
                  { id: 'transfer', name: 'Transfer' }
                ].map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setPaymentMethod(item.id as any)}
                    className={`flex-1 py-2.5 px-1 rounded-xl items-center border ${
                      paymentMethod === item.id
                        ? 'bg-[#2563eb] border-[#2563eb]'
                        : 'bg-[#131d3b] border-[#1e293b]'
                    }`}
                  >
                    <Text className={`text-[11px] font-bold ${
                      paymentMethod === item.id ? 'text-white' : 'text-[#94a3b8]'
                    }`}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="p-3 rounded-xl bg-[#131d3b] border border-[#1e293b] flex-row items-center gap-2.5">
              <MaterialIcons name="schedule" size={16} color="#60a5fa" />
              <View className="flex-1">
                <Text className="text-[10px] text-[#94a3b8]">Estimasi Tiba:</Text>
                <Text className="text-[11px] text-white font-semibold">{estimatedDelivery}</Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between pt-2 border-t border-[#1e293b]">
              <View>
                <Text className="text-[10px] text-[#94a3b8]">Total Pembayaran</Text>
                <Text className="text-[18px] font-extrabold text-[#60a5fa]">
                  {formatRupiah(grandTotal)}
                </Text>
              </View>

              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={() => setIsCheckoutModalOpen(false)}
                  className="px-4 py-3 rounded-full bg-[#131d3b] border border-[#1e293b]"
                >
                  <Text className="text-[13px] font-bold text-[#cbd5e1]">Batal</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleConfirmCheckout}
                  activeOpacity={0.85}
                  className="px-5 py-3 rounded-full bg-[#2563eb] flex-row items-center gap-1.5"
                >
                  <MaterialIcons name="check" size={16} color="#ffffff" />
                  <Text className="text-[13px] font-bold text-white">Bayar Sekarang</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Draft Save Modal */}
      <Modal
        visible={isDraftModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsDraftModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/70">
          <View
            className="bg-[#0f172a] rounded-t-3xl p-5 border-t border-[#3b82f6]/50 gap-4"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#1e293b]">
              <Text className="text-[16px] font-bold text-white">Simpan Draft ke Cloud</Text>
              <TouchableOpacity
                onPress={() => setIsDraftModalOpen(false)}
                disabled={isSavingDraft}
                className="w-8 h-8 items-center justify-center rounded-full bg-[#131d3b]"
              >
                <MaterialIcons name="close" size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View className="gap-2">
              <Text className="text-[12px] text-[#cbd5e1] font-semibold">Nama Rakitan</Text>
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                editable={!isSavingDraft}
                placeholder="Contoh: PC Gaming 4K RTX"
                placeholderTextColor="#64748b"
                className="h-12 px-3.5 rounded-xl bg-[#0b132b] border border-[#3b82f6]/40 text-white text-[13px]"
              />
              <Text className="text-[11px] text-[#94a3b8]">
                {filledCount} komponen • {totalWattage}W • {formatRupiah(totalPrice)}
              </Text>
            </View>

            <View className="flex-row gap-2 pt-1">
              <TouchableOpacity
                onPress={() => setIsDraftModalOpen(false)}
                disabled={isSavingDraft}
                className="flex-1 py-3 rounded-full bg-[#131d3b] border border-[#1e293b] items-center justify-center"
              >
                <Text className="text-[13px] font-bold text-[#cbd5e1]">Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmSaveDraft}
                disabled={isSavingDraft}
                className="flex-1 py-3 rounded-full bg-[#2563eb] items-center justify-center flex-row gap-1.5"
              >
                {isSavingDraft && <ActivityIndicator size="small" color="#ffffff" />}
                <Text className="text-[13px] font-bold text-white">
                  {isSavingDraft ? 'Menyimpan...' : 'Simpan Cloud'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sticky Bottom Action Bar - Solid Navy */}
      <View
        className="absolute left-0 right-0 z-50 bg-[#0f172a] border-t border-[#1e293b] px-4 py-3"
        style={{
          bottom: Math.max(insets.bottom, 12) + 54,
          backgroundColor: '#0f172a',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.25,
          shadowRadius: 10,
          elevation: 8,
        }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[10px] text-[#94a3b8] font-semibold uppercase tracking-wider">
              Pricing Total
            </Text>
            <Text className="text-[18px] font-extrabold text-white">
              {formatRupiah(grandTotal > 0 ? grandTotal : totalPrice)}
            </Text>
            <Text className="text-[10px] font-semibold text-[#60a5fa]">
              {filledCount} Komponen Terpilih
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={handleDraft}
              className="px-3.5 py-3 rounded-full bg-[#131d3b] border border-[#3b82f6]/50 flex-row items-center gap-1"
            >
              <MaterialIcons name="bookmark-border" size={16} color="#94a3b8" />
              <Text className="text-white text-[12px] font-bold">Draft</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCheckout}
              activeOpacity={0.85}
              className="px-5 py-3 rounded-full bg-[#2563eb] flex-row items-center gap-1.5"
            >
              <MaterialIcons name="flash-on" size={16} color="#ffffff" />
              <Text className="text-white text-[13px] font-bold">Buy Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}
