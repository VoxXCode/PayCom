import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useBuild, BuildSlot, CatalogItem } from '../../context/BuildContext';
import PayComLogo from '../../components/PayComLogo';

const PC_HERO_IMAGE = require('../../../assets/images/pc-hero.jpg');

type SortMode = 'default' | 'price-asc' | 'price-desc';

interface SlotRowProps {
  slot: BuildSlot;
  onOpenPicker: (slotId: string) => void;
  onRemove: (slotId: string) => void;
  onOpenDetail: (item: CatalogItem, slotId: string, slotName: string) => void;
  formatRupiah: (price: number) => string;
}

const SlotRow = memo(function SlotRow({
  slot,
  onOpenPicker,
  onRemove,
  onOpenDetail,
  formatRupiah,
}: SlotRowProps) {
  const item = slot.selectedItem;

  if (!item) {
    return (
      <TouchableOpacity
        onPress={() => onOpenPicker(slot.id)}
        activeOpacity={0.78}
        className="w-full min-h-[64px] rounded-[16px] bg-white border border-[#ECECEC] px-2.5 py-2 flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-3.5 flex-1 pr-2">
          <View className="w-11 h-11 rounded-xl bg-[#F2F2F2] items-center justify-center">
            <MaterialIcons name={slot.icon} size={21} color="#1A1A1A" />
          </View>
          <Text className="text-[15px] font-medium text-[#1A1A1A]">{slot.name}</Text>
        </View>

        <View className="w-11 h-11 rounded-xl bg-[#1A1A1A] items-center justify-center">
          <MaterialIcons name="add" size={22} color="#FFFFFF" />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View className="w-full min-h-[68px] rounded-[16px] bg-white border border-[#ECECEC] px-2.5 py-2 flex-row items-center justify-between gap-2.5">
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => onOpenDetail(item, slot.id, slot.name)}
        className="flex-row items-center gap-3 flex-1"
      >
        <View className="w-11 h-11 rounded-xl bg-[#F5F5F5] overflow-hidden items-center justify-center p-1 shrink-0">
          <Image
            source={{ uri: item.image }}
            style={{ width: '100%', height: '100%', borderRadius: 8 }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        </View>

        <View className="flex-1">
          <Text className="text-[14px] font-medium text-[#1A1A1A] leading-snug" numberOfLines={1}>
            {item.name}
          </Text>
          <View className="flex-row items-center gap-1.5 mt-0.5 flex-wrap">
            <Text className="text-[12px] font-semibold text-[#1A1A1A]">
              {formatRupiah(item.price)}
            </Text>
            <View className="flex-row items-center">
              <MaterialIcons name="bolt" size={13} color="#FE6900" />
              <Text className="text-[11px] font-medium text-[#6A6A6A]">{item.wattage}W</Text>
            </View>
            <Text className="text-[11px] font-medium text-[#FE6900] underline">Detail</Text>
          </View>
        </View>
      </TouchableOpacity>

      <View className="flex-row items-center bg-[#F2F2F2] rounded-xl h-11 px-0.5">
        <TouchableOpacity
          onPress={() => onOpenPicker(slot.id)}
          accessibilityLabel={`Ganti ${slot.name}`}
          className="w-10 h-11 items-center justify-center"
        >
          <MaterialIcons name="refresh" size={18} color="#1A1A1A" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onRemove(slot.id)}
          accessibilityLabel={`Hapus ${slot.name}`}
          className="w-10 h-11 items-center justify-center"
        >
          <MaterialIcons name="close" size={18} color="#1A1A1A" />
        </TouchableOpacity>
      </View>
    </View>
  );
});

interface PickerProductCardProps {
  item: CatalogItem;
  isCurrent: boolean;
  onSelect: (item: CatalogItem) => void;
  onOpenDetail: (item: CatalogItem) => void;
  formatRupiah: (price: number) => string;
}

const PickerProductCard = memo(function PickerProductCard({
  item,
  isCurrent,
  onSelect,
  onOpenDetail,
  formatRupiah,
}: PickerProductCardProps) {
  const specLines = useMemo(
    () =>
      item.specs
        .split('•')
        .map((s) => s.trim())
        .filter(Boolean),
    [item.specs]
  );

  return (
    <View className="rounded-[20px] bg-[#F5F5F5] p-4 gap-3.5">
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onOpenDetail(item)}
        className="flex-row gap-3.5 items-start"
      >
        <View className="w-[78px] h-[78px] rounded-2xl bg-white p-1.5 items-center justify-center relative shrink-0">
          <Image
            source={{ uri: item.image }}
            style={{ width: '100%', height: '100%', borderRadius: 12 }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          {isCurrent && (
            <View className="absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full bg-[#FE6900] border-2 border-[#F5F5F5] items-center justify-center">
              <MaterialIcons name="check" size={14} color="#FFFFFF" />
            </View>
          )}
        </View>

        <View className="flex-1">
          <Text className="text-[15px] font-semibold text-[#1A1A1A] leading-snug" numberOfLines={2}>
            {item.name}
          </Text>

          <View className="mt-1.5 gap-0.5">
            {specLines.slice(0, 2).map((line, idx) => (
              <Text key={idx} className="text-[12px] text-[#6A6A6A]" numberOfLines={1}>
                {line}
              </Text>
            ))}
            <Text className="text-[12px] text-[#6A6A6A]">
              Daya: <Text className="text-[#1A1A1A] font-medium">{item.wattage}W TDP</Text>
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View className="flex-row items-center justify-between pt-1">
        <Text className="text-[17px] font-bold text-[#1A1A1A]">{formatRupiah(item.price)}</Text>

        <TouchableOpacity
          onPress={() => onSelect(item)}
          activeOpacity={0.85}
          className="h-11 px-4 rounded-xl flex-row items-center justify-center gap-1.5"
          style={{
            backgroundColor: isCurrent ? '#FE6900' : '#1A1A1A',
          }}
        >
          <MaterialIcons name={isCurrent ? 'check' : 'add'} size={17} color="#FFFFFF" />
          <Text className="text-[13px] font-semibold text-white">
            {isCurrent ? 'Terpasang' : 'Tambah ke Rakitan'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    slots,
    CATALOG,
    filledCount,
    setSlotItem,
    removeSlotItem,
    quickFill,
    resetSlots,
    triggerHaptic,
    formatRupiah,
  } = useBuild();

  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [modalSearch, setModalSearch] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);

  const [detailTarget, setDetailTarget] = useState<{
    item: CatalogItem;
    slotId: string;
    slotName: string;
  } | null>(null);

  const activeSlot = useMemo(
    () => slots.find((s) => s.id === activeSlotId),
    [slots, activeSlotId]
  );

  const availableItems = useMemo(
    () => (activeSlot ? CATALOG[activeSlot.category] || [] : []),
    [CATALOG, activeSlot]
  );

  const filteredModalItems = useMemo(() => {
    const q = modalSearch.toLowerCase();
    return availableItems
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.specs.toLowerCase().includes(q) ||
          item.badges.some((b) => b.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        if (sortMode === 'price-asc') return a.price - b.price;
        if (sortMode === 'price-desc') return b.price - a.price;
        return 0;
      });
  }, [availableItems, modalSearch, sortMode]);

  const handleOpenPicker = useCallback(
    (slotId: string) => {
      void triggerHaptic('light');
      const slot = slots.find((s) => s.id === slotId);
      setActiveSlotId(slotId);
      setModalSearch('');
      setSortMode('default');
      setIsPickerOpen(true);
      if (slot) {
        (router as any).setParams({ slot: slot.category });
      }
    },
    [router, slots, triggerHaptic]
  );

  const handleClosePicker = useCallback(() => {
    setIsPickerOpen(false);
    (router as any).setParams({ slot: '' });
  }, [router]);

  const handleSelectComponent = useCallback(
    (item: CatalogItem, targetSlotId?: string) => {
      const id = targetSlotId ?? activeSlotId;
      if (!id) return;
      setSlotItem(id, item);
      setDetailTarget(null);
      handleClosePicker();
    },
    [activeSlotId, handleClosePicker, setSlotItem]
  );

  const handleRemoveComponent = useCallback(
    (slotId: string) => {
      void triggerHaptic('light');
      removeSlotItem(slotId);
    },
    [removeSlotItem, triggerHaptic]
  );

  const handleOpenDetailFromRow = useCallback(
    (item: CatalogItem, slotId: string, slotName: string) => {
      void triggerHaptic('light');
      setDetailTarget({ item, slotId, slotName });
    },
    [triggerHaptic]
  );

  const handleOpenDetailFromPicker = useCallback(
    (item: CatalogItem) => {
      if (!activeSlot) return;
      void triggerHaptic('light');
      setDetailTarget({ item, slotId: activeSlot.id, slotName: activeSlot.name });
    },
    [activeSlot, triggerHaptic]
  );

  const cycleSortMode = useCallback(() => {
    void triggerHaptic('light');
    setSortMode((prev) =>
      prev === 'default' ? 'price-asc' : prev === 'price-asc' ? 'price-desc' : 'default'
    );
  }, [triggerHaptic]);

  const detailSpecRows = useMemo(() => {
    if (!detailTarget) return [];
    const { item, slotName } = detailTarget;
    const parts = item.specs
      .split('•')
      .map((p) => p.trim())
      .filter(Boolean);

    const rows: { label: string; value: string }[] = [
      { label: 'Kategori', value: slotName },
      { label: 'Harga Resmi', value: formatRupiah(item.price) },
      { label: 'Estimasi Daya (TDP)', value: `${item.wattage}W` },
    ];

    parts.forEach((part, idx) => {
      rows.push({
        label:
          idx === 0
            ? 'Konfigurasi Utama'
            : idx === 1
              ? 'Performa / Kecepatan'
              : `Spesifikasi ${idx + 1}`,
        value: part,
      });
    });

    if (item.badges.length > 0) {
      rows.push({
        label: 'Dukungan Fitur',
        value: item.badges.join(', '),
      });
    }

    return rows;
  }, [detailTarget, formatRupiah]);

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      {/* Top Clean Header */}
      <View className="w-full bg-white" style={{ paddingTop: Math.max(insets.top, 14) }}>
        <View className="w-full max-w-[460px] self-center h-14 px-5 flex-row items-center justify-between">
          <PayComLogo variant="orange" size="md" />

          <TouchableOpacity
            onPress={() => {
              void triggerHaptic('light');
              setIsMenuOpen(true);
            }}
            activeOpacity={0.75}
            accessibilityLabel="Menu Opsi"
            className="w-11 h-11 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] items-center justify-center"
          >
            <MaterialIcons name="more-horiz" size={22} color="#1A1A1A" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-white"
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: 112 + Math.max(insets.bottom, 14),
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[460px] self-center">
          {/* Hero Studio PC Showcase Card (#F2F2F2 Concrete) */}
          <View className="w-full h-[196px] rounded-[22px] bg-[#F2F2F2] overflow-hidden items-center justify-center mb-6 p-3">
            <Image
              source={PC_HERO_IMAGE}
              style={{ width: '100%', height: '100%' }}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </View>

          {/* Section Title: "Pilih Komponen PC" */}
          <View className="flex-row items-center justify-between mb-3.5">
            <Text className="text-[19px] font-semibold text-[#1A1A1A] tracking-tight">
              Pilih <Text className="text-[#FE6900] font-semibold">Komponen PC</Text>
            </Text>

            {filledCount > 0 ? (
              <TouchableOpacity
                onPress={resetSlots}
                activeOpacity={0.75}
                className="h-9 px-3.5 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <Text className="text-[12px] font-semibold text-[#6A6A6A]">Reset</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={quickFill}
                activeOpacity={0.8}
                className="h-9 px-3.5 rounded-full bg-[#FFF3EB] items-center justify-center flex-row gap-1"
              >
                <MaterialIcons name="auto-awesome" size={14} color="#FE6900" />
                <Text className="text-[12px] font-semibold text-[#FE6900]">Auto Rakit</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Memoized Component Slot List */}
          <View className="gap-2.5">
            {slots.map((slot) => (
              <SlotRow
                key={slot.id}
                slot={slot}
                onOpenPicker={handleOpenPicker}
                onRemove={handleRemoveComponent}
                onOpenDetail={handleOpenDetailFromRow}
                formatRupiah={formatRupiah}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Top-Right Three-Dot Dropdown Menu */}
      <Modal
        visible={isMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMenuOpen(false)}
      >
        <Pressable className="flex-1 bg-black/25" onPress={() => setIsMenuOpen(false)}>
          <View className="w-full max-w-[460px] self-center items-end px-5">
            <Pressable
              onPress={(e) => e.stopPropagation()}
              className="w-64 rounded-2xl bg-white border border-[#EBEBEB] p-2"
              style={{
                marginTop: Math.max(insets.top, 14) + 56,
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.14,
                shadowRadius: 20,
                elevation: 10,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  setIsMenuOpen(false);
                  router.push('/recommendations' as any);
                }}
                activeOpacity={0.75}
                className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
              >
                <MaterialIcons name="auto-awesome" size={19} color="#FE6900" />
                <Text className="text-[13px] font-semibold text-[#1A1A1A] flex-1">
                  Rekomendasi Rakitan PC
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsMenuOpen(false);
                  quickFill();
                }}
                activeOpacity={0.75}
                className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
              >
                <MaterialIcons name="bolt" size={19} color="#1A1A1A" />
                <Text className="text-[13px] font-medium text-[#1A1A1A] flex-1">
                  Rakit Otomatis
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsMenuOpen(false);
                  router.push({
                    pathname: '/camera',
                    params: { target: 'setup', from: 'home' },
                  });
                }}
                activeOpacity={0.75}
                className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
              >
                <MaterialIcons name="photo-camera" size={19} color="#1A1A1A" />
                <Text className="text-[13px] font-medium text-[#1A1A1A] flex-1">
                  Foto Setup PC
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsMenuOpen(false);
                  router.push('/(tabs)/explore');
                }}
                activeOpacity={0.75}
                className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
              >
                <MaterialIcons name="receipt-long" size={19} color="#1A1A1A" />
                <Text className="text-[13px] font-medium text-[#1A1A1A] flex-1">
                  Ringkasan Rakitan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsMenuOpen(false);
                  router.push('/invoice');
                }}
                activeOpacity={0.75}
                className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
              >
                <MaterialIcons name="upload-file" size={19} color="#1A1A1A" />
                <Text className="text-[13px] font-medium text-[#1A1A1A] flex-1">
                  Invoice & Upload Bukti
                </Text>
              </TouchableOpacity>

              {filledCount > 0 && (
                <View className="mt-1 pt-1 border-t border-[#F0F0F0]">
                  <TouchableOpacity
                    onPress={() => {
                      setIsMenuOpen(false);
                      resetSlots();
                    }}
                    activeOpacity={0.75}
                    className="min-h-[46px] px-3 rounded-xl flex-row items-center gap-2.5"
                  >
                    <MaterialIcons name="delete-outline" size={19} color="#DC2626" />
                    <Text className="text-[13px] font-semibold text-[#DC2626] flex-1">
                      Reset Komponen
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Full-Screen Component Picker Modal with Efficient FlatList Rendering */}
      <Modal visible={isPickerOpen} animationType="slide" onRequestClose={handleClosePicker}>
        <View className="flex-1 bg-white" style={{ paddingTop: Math.max(insets.top, 14) }}>
          <View className="w-full max-w-[460px] self-center flex-1">
            <View className="h-14 px-5 flex-row items-center justify-between">
              <TouchableOpacity
                onPress={handleClosePicker}
                accessibilityLabel="Kembali"
                className="w-11 h-11 rounded-full bg-[#F5F5F5] items-center justify-center"
              >
                <MaterialIcons name="chevron-left" size={26} color="#1A1A1A" />
              </TouchableOpacity>

              <Text className="text-[18px] font-semibold text-[#1A1A1A]">
                {activeSlot?.name || 'Pilih Komponen'}
              </Text>

              <View className="w-11" />
            </View>

            <View className="px-5 pt-2 pb-4 flex-row items-center gap-2.5">
              <View className="flex-1 h-12 rounded-2xl bg-[#F7F7F7] border border-[#E8E8E8] px-3.5 flex-row items-center gap-2">
                <MaterialIcons name="search" size={20} color="#6A6A6A" />
                <TextInput
                  value={modalSearch}
                  onChangeText={setModalSearch}
                  placeholder={`Cari ${activeSlot?.name?.toLowerCase() || 'komponen'}...`}
                  placeholderTextColor="#6A6A6A"
                  className="flex-1 h-full text-[14px] text-[#1A1A1A]"
                />
                {modalSearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setModalSearch('')}
                    className="w-8 h-8 items-center justify-center"
                  >
                    <MaterialIcons name="close" size={18} color="#6A6A6A" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={cycleSortMode}
                activeOpacity={0.85}
                accessibilityLabel="Filter Urutan Harga"
                className="w-12 h-12 rounded-2xl items-center justify-center"
                style={{
                  backgroundColor: sortMode === 'default' ? '#1A1A1A' : '#FE6900',
                }}
              >
                <MaterialIcons name="tune" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {sortMode !== 'default' && (
              <View className="px-5 pb-3 flex-row items-center justify-between">
                <View className="px-3 py-1 rounded-full bg-[#FFF3EB]">
                  <Text className="text-[11px] font-semibold text-[#FE6900]">
                    Urutan: {sortMode === 'price-asc' ? 'Harga Termurah' : 'Harga Termahal'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSortMode('default')}>
                  <Text className="text-[12px] font-medium text-[#6A6A6A]">Reset Filter</Text>
                </TouchableOpacity>
              </View>
            )}

            <FlatList
              data={filteredModalItems}
              keyExtractor={(item) => item.id}
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={5}
              removeClippedSubviews
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: 20,
                gap: 14,
                paddingBottom: Math.max(insets.bottom, 24) + 16,
              }}
              ListEmptyComponent={
                <View className="py-16 items-center justify-center">
                  <View className="w-14 h-14 rounded-2xl bg-[#F2F2F2] items-center justify-center mb-3">
                    <MaterialIcons name="search-off" size={28} color="#6A6A6A" />
                  </View>
                  <Text className="text-[15px] font-semibold text-[#1A1A1A]">
                    Komponen tidak ditemukan
                  </Text>
                  <Text className="text-[12px] text-[#6A6A6A] mt-1">
                    Coba kata kunci pencarian lain.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <PickerProductCard
                  item={item}
                  isCurrent={activeSlot?.selectedItem?.id === item.id}
                  onSelect={handleSelectComponent}
                  onOpenDetail={handleOpenDetailFromPicker}
                  formatRupiah={formatRupiah}
                />
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Part Specification Bottom Sheet */}
      <Modal
        visible={detailTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailTarget(null)}
      >
        <Pressable
          className="flex-1 bg-black/45 justify-end"
          onPress={() => setDetailTarget(null)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] px-5 pt-5 max-h-[82%]"
            style={{ paddingBottom: Math.max(insets.bottom, 20) + 8 }}
          >
            {detailTarget && (
              <>
                <View className="flex-row items-center justify-between mb-4">
                  <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                    Detail {detailTarget.slotName}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setDetailTarget(null)}
                    className="w-11 h-11 rounded-full bg-[#F5F5F5] items-center justify-center"
                  >
                    <MaterialIcons name="close" size={20} color="#1A1A1A" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View className="flex-row items-center gap-4 mb-5">
                    <View className="w-[84px] h-[84px] rounded-2xl bg-[#F2F2F2] p-2 items-center justify-center shrink-0">
                      <Image
                        source={{ uri: detailTarget.item.image }}
                        style={{ width: '100%', height: '100%', borderRadius: 12 }}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[16px] font-semibold text-[#1A1A1A] leading-snug">
                        {detailTarget.item.name}
                      </Text>
                      <Text className="text-[15px] font-bold text-[#FE6900] mt-1">
                        {formatRupiah(detailTarget.item.price)}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-[13px] font-semibold text-[#1A1A1A] mb-2.5">
                    Spesifikasi
                  </Text>

                  <View className="rounded-2xl overflow-hidden border border-[#F0F0F0] mb-5">
                    {detailSpecRows.map((row, index) => (
                      <View
                        key={`${row.label}-${index}`}
                        className="px-3.5 py-3 flex-row items-center justify-between gap-3"
                        style={{
                          backgroundColor: index % 2 === 0 ? '#F5F5F5' : '#FFFFFF',
                        }}
                      >
                        <Text className="text-[13px] text-[#6A6A6A] flex-1">{row.label}</Text>
                        <Text className="text-[13px] font-medium text-[#1A1A1A] text-right flex-1">
                          {row.value}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>

                <View className="flex-row gap-2.5 pt-2">
                  <TouchableOpacity
                    onPress={() => setDetailTarget(null)}
                    className="flex-1 h-[50px] rounded-full bg-[#F2F2F2] items-center justify-center"
                  >
                    <Text className="text-[14px] font-semibold text-[#1A1A1A]">Tutup</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      handleSelectComponent(detailTarget.item, detailTarget.slotId)
                    }
                    className="flex-[1.5] h-[50px] rounded-full bg-[#1A1A1A] items-center justify-center flex-row gap-1.5"
                  >
                    <MaterialIcons name="check" size={18} color="#FFFFFF" />
                    <Text className="text-[14px] font-semibold text-white">Pilih Komponen</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
